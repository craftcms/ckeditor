<?php

namespace Helper;

use Codeception\Module;
use Codeception\TestInterface;
use craft\ckeditor\Field;
use ReflectionProperty;

/**
 * Clears CKEditor’s static caches before each test.
 */
class Ckeditor extends Module
{
    public function _before(TestInterface $test): void
    {
        // Nested entry managers are cached by field ID, and IDs get reused once a suite reinstalls the database
        (new ReflectionProperty(Field::class, 'entryManagers'))->setValue(null, []);
    }
}
