<?php

if (!defined('ABSPATH')) {
    exit;
}

/**
 * Temporary CF7 + WordPress Mail + SMTP diagnostics.
 *
 * Remove after debugging.
 */

function frame_mail_request_id()
{
    static $id = null;

    if ($id === null) {
        $id = wp_generate_uuid4();
    }

    return $id;
}

function frame_mail_log($event, array $data = [])
{
    $record = [
        'time_utc'   => gmdate('c'),
        'request_id' => frame_mail_request_id(),
        'event'      => $event,
        'data'       => $data,
    ];

    $line = wp_json_encode(
        $record,
        JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES
    );

    if ($line === false) {
        error_log('[frame CF7] JSON encoding failed');
        return;
    }

    $config_dir = is_file(ABSPATH . 'wp-config.php') ? ABSPATH : dirname(ABSPATH);
    $log_dir = $config_dir . '/logs/contact-form-7';
    if (!is_dir($log_dir) && !@mkdir($log_dir, 0750, true) && !is_dir($log_dir)) {
        error_log('[frame CF7] Cannot create logs/contact-form-7');
        return;
    }

    $log_path = $log_dir . '/submissions.php';
    $file = !is_link($log_path) ? @fopen($log_path, 'ab') : false;
    if ($file === false) {
        error_log('[frame CF7] Cannot open logs/contact-form-7/submissions.php');
        return;
    }

    try {
        if (!flock($file, LOCK_EX)) {
            error_log('[frame CF7] Cannot lock submissions.php');
            return;
        }

        $stat = fstat($file);
        if ($stat === false) {
            error_log('[frame CF7] Cannot read submissions.php metadata');
            return;
        }

        $entry = $stat['size'] === 0 ? "<?php http_response_code(404); exit; __halt_compiler();\n" : '';
        $entry .= $line . "\n";
        if (@fwrite($file, $entry) !== strlen($entry) || !fflush($file)) {
            error_log('[frame CF7] Cannot write submissions.php');
        }
    } finally {
        fclose($file);
    }
}

add_filter('rest_pre_dispatch', function ($response, $server, $request) {
    if ($request->get_method() !== 'POST'
        || !preg_match('~^/contact-form-7/v1/contact-forms/(\d+)/feedback/?$~', $request->get_route(), $match)
    ) {
        return $response;
    }

    $started = microtime(true);
    frame_mail_log('feedback_started', ['form_id' => (int) $match[1]]);

    register_shutdown_function(function () use ($started) {
        $last_error = error_get_last();
        $fatal_types = E_ERROR | E_PARSE | E_CORE_ERROR | E_COMPILE_ERROR | E_USER_ERROR | E_RECOVERABLE_ERROR;
        frame_mail_log('feedback_finished', [
            'http_status' => http_response_code(),
            'duration_ms' => (int) round((microtime(true) - $started) * 1000),
            'fatal_error_type' => ($last_error && ($last_error['type'] & $fatal_types))
                ? $last_error['type']
                : null,
        ]);
    });

    return $response;
}, 10, 3);

/**
 * 1. CF7: before mail processing.
 */

add_action('wpcf7_before_send_mail', function ($form) {

    frame_mail_log('cf7_before_send_mail', [
        'form_id' => (int) $form->id(),
    ]);
}, 10, 1);


/**
 * 2. CF7: mail accepted.
 */

add_action('wpcf7_mail_sent', function ($form) {

    frame_mail_log('cf7_mail_sent', [
        'form_id' => (int) $form->id(),
    ]);
}, 10, 1);


/**
 * 3. CF7: mail failed.
 */

add_action('wpcf7_mail_failed', function ($form) {

    frame_mail_log('cf7_mail_failed', [
        'form_id' => (int) $form->id(),
    ]);
}, 10, 1);


/**
 * 4. CF7: final submission result.
 */

add_action('wpcf7_submit', function ($form, $result) {

    frame_mail_log('cf7_submit', [
        'form_id' => (int) $form->id(),
        'status' => (string) ($result['status'] ?? 'unknown'),
        'demo_mode' => !empty($result['demo_mode']),
        'invalid_field_count' => count(
            $result['invalid_fields'] ?? []
        ),
    ]);
}, 10, 2);


/**
 * 5. WordPress: wp_mail() invoked.
 *
 * Never log message bodies, subjects, headers
 * or recipient addresses.
 */

add_filter('wp_mail', function ($args) {

    frame_mail_log('wp_mail_called', [
        'has_recipients' => !empty($args['to']),
        'has_subject' => !empty($args['subject']),
        'has_message' => !empty($args['message']),
        'attachment_count' => count(
            (array) ($args['attachments'] ?? [])
        ),
    ]);

    return $args;
}, 9999);


/**
 * 6. WordPress: mail sending was short-circuited.
 *
 * Some plugins bypass PHPMailer entirely.
 */

add_filter('pre_wp_mail', function ($return, $atts) {

    if ($return !== null) {
        frame_mail_log('wp_mail_short_circuited', [
            'result' => (bool) $return,
        ]);
    }

    return $return;
}, PHP_INT_MAX, 2);


/**
 * 7. PHPMailer configuration.
 *
 * Run late to inspect SMTP plugin configuration.
 */

add_action('phpmailer_init', function ($mailer) {

    frame_mail_log('phpmailer_initialized', [
        'mailer' => (string) $mailer->Mailer,
        'host' => (string) $mailer->Host,
        'port' => (int) $mailer->Port,
        'smtp_auth' => (bool) $mailer->SMTPAuth,
        'smtp_secure' => (string) $mailer->SMTPSecure,
        'smtp_auto_tls' => (bool) $mailer->SMTPAutoTLS,
        'from_matches_username' =>
        !empty($mailer->Username) &&
            strcasecmp(
                $mailer->From,
                $mailer->Username
            ) === 0,
    ]);

    /**
     * SMTP protocol diagnostics.
     *
     * Capture only SMTP server reply status codes.
     * Never capture CLIENT -> SERVER commands because
     * they can contain authentication data or mail bodies.
     */

    if (strtolower((string) $mailer->Mailer) !== 'smtp') {
        return;
    }

    $mailer->SMTPDebug = 2;

    $mailer->Debugoutput = function ($message, $level) {

        if (!str_starts_with($message, 'SERVER -> CLIENT:')) {
            return;
        }

        // Strip the protocol prefix and read only SMTP status.
        $response = trim(
            substr(
                $message,
                strlen('SERVER -> CLIENT:')
            )
        );

        if (preg_match('/^([2345]\d{2})([ -])/', $response, $m)) {
            frame_mail_log('smtp_server_response', [
                'smtp_code' => (int) $m[1],
                'continuation' => $m[2] === '-',
            ]);
        }
    };
}, 99999, 1);


/**
 * 8. WordPress: PHPMailer succeeded.
 *
 * This means the send operation succeeded,
 * NOT that the recipient received the message.
 */

add_action('wp_mail_succeeded', function ($mail_data) {

    frame_mail_log('wp_mail_succeeded', [
        'result' => true,
    ]);
}, 10, 1);


/**
 * 9. WordPress: PHPMailer failed.
 */

add_action('wp_mail_failed', function ($error) {

    $data = $error->get_error_data();

    frame_mail_log('wp_mail_failed', [
        'error_code' => $error->get_error_code(),
        'exception_code' => is_array($data)
            ? ($data['phpmailer_exception_code'] ?? null)
            : null,
    ]);
}, 10, 1);
