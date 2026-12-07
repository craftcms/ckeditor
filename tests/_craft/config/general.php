<?php

use craft\helpers\App;

return [
    'devMode' => true,
    'securityKey' => App::env('SECURITY_KEY'),
    // Keeps published control panel resources (cpresources/) out of the package root
    'aliases' => [
        '@webroot' => dirname(__DIR__) . '/web',
    ],
    // Functional tests post to Ajax-only actions, so there's no form to read a CSRF token from
    'enableCsrfProtection' => false,
];
