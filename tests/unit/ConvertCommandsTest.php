<?php

namespace craftcms\ckeditortests\unit;

use Codeception\Attribute\DataProvider;
use Codeception\Test\Unit;
use Craft;
use craft\ckeditor\console\controllers\ConvertController;
use craft\ckeditor\Field;
use craft\ckeditor\Plugin;
use craft\fields\PlainText;
use yii\console\ExitCode;

class ConvertCommandsTest extends Unit
{
    #[DataProvider('commandProvider')]
    public function testRequiresAnInteractiveTerminal(string $action, array $args): void
    {
        $controller = $this->controller();
        $controller->interactive = false;

        self::assertSame(ExitCode::UNSPECIFIED_ERROR, $controller->runAction($action, $args));
        self::assertStringContainsString('This command must be run interactively.', $controller->output);
    }

    public static function commandProvider(): array
    {
        return [
            'matrix' => ['matrix', ['body']],
            'redactor' => ['redactor', []],
        ];
    }

    public function testReportsWhenThereAreNoRedactorFieldsToConvert(): void
    {
        $controller = $this->controller();

        self::assertSame(ExitCode::OK, $controller->runAction('redactor'));
        self::assertStringContainsString('No Redactor fields found.', $controller->output);
    }

    public function testConvertsMultipleNestedRedactorFieldsWhenBlockUidEndsInFieldsMaskChars(): void
    {
        $projectConfig = Craft::$app->getProjectConfig();
        $blockDefUid = 'a1b2c3d4-0000-0000-0000-000000000def';
        $blockNumUid = 'a1b2c3d4-0000-0000-0000-000000000123';
        $singleBlockDUid = 'a1b2c3d4-0000-0000-0000-00000000000d';
        $singleBlockEUid = 'a1b2c3d4-0000-0000-0000-00000000000e';

        $redactorField = static fn(string $handle): array => [
            'handle' => $handle,
            'name' => ucfirst($handle),
            'type' => 'craft\\redactor\\Field',
            'settings' => [
                'configSelectionMode' => 'manual',
                'manualConfig' => '{"buttons":["bold","italic"]}',
            ],
        ];

        $projectConfig->set("matrixBlockTypes.$blockDefUid", [
            'handle' => 'blockDef',
            'fields' => [
                '11111111-1111-1111-1111-111111111111' => $redactorField('textLeft'),
                '22222222-2222-2222-2222-222222222222' => $redactorField('textRight'),
            ],
        ]);
        $projectConfig->set("matrixBlockTypes.$blockNumUid", [
            'handle' => 'blockNum',
            'fields' => [
                '33333333-3333-3333-3333-333333333333' => $redactorField('bodyA'),
                '44444444-4444-4444-4444-444444444444' => $redactorField('bodyB'),
            ],
        ]);
        $projectConfig->set("matrixBlockTypes.$singleBlockDUid", [
            'handle' => 'blockSingleD',
            'fields' => [
                '55555555-5555-5555-5555-555555555555' => $redactorField('onlyD'),
            ],
        ]);
        $projectConfig->set("matrixBlockTypes.$singleBlockEUid", [
            'handle' => 'blockSingleE',
            'fields' => [
                '66666666-6666-6666-6666-666666666666' => $redactorField('onlyE'),
            ],
        ]);

        try {
            $controller = $this->controller();
            self::assertSame(ExitCode::OK, $controller->runAction('redactor'));

            self::assertSame(Field::class, $projectConfig->get("matrixBlockTypes.$blockDefUid.fields.11111111-1111-1111-1111-111111111111.type"));
            self::assertSame(Field::class, $projectConfig->get("matrixBlockTypes.$blockDefUid.fields.22222222-2222-2222-2222-222222222222.type"));
            self::assertSame(Field::class, $projectConfig->get("matrixBlockTypes.$blockNumUid.fields.33333333-3333-3333-3333-333333333333.type"));
            self::assertSame(Field::class, $projectConfig->get("matrixBlockTypes.$blockNumUid.fields.44444444-4444-4444-4444-444444444444.type"));
            self::assertSame(Field::class, $projectConfig->get("matrixBlockTypes.$singleBlockDUid.fields.55555555-5555-5555-5555-555555555555.type"));
            self::assertSame(Field::class, $projectConfig->get("matrixBlockTypes.$singleBlockEUid.fields.66666666-6666-6666-6666-666666666666.type"));
        } finally {
            $projectConfig->remove('matrixBlockTypes');
        }
    }

    public function testRejectsAnUnknownFieldHandle(): void
    {
        $controller = $this->controller();

        self::assertSame(ExitCode::UNSPECIFIED_ERROR, $controller->runAction('matrix', ['missing']));
        self::assertStringContainsString('Invalid field handle: missing', $controller->output);
    }

    public function testRejectsFieldsThatArentMatrixFields(): void
    {
        $field = new PlainText(['name' => 'Summary', 'handle' => 'summary']);
        self::assertTrue(Craft::$app->getFields()->saveField($field));

        $controller = $this->controller();

        self::assertSame(ExitCode::UNSPECIFIED_ERROR, $controller->runAction('matrix', ['summary']));
        self::assertStringContainsString('“Summary” is not a Matrix field.', $controller->output);
    }

    /**
     * Returns the convert controller, collecting its output instead of writing it to the terminal.
     */
    private function controller(): ConvertController
    {
        $controller = new class('convert', Plugin::getInstance()) extends ConvertController {
            public string $output = '';

            public function stdout($string)
            {
                $this->output .= $string;
                return strlen($string);
            }

            public function stderr($string)
            {
                return $this->stdout($string);
            }

            public function confirm($message, $default = false): bool
            {
                return true;
            }
        };

        // Tests have no terminal attached, so it would otherwise default to non-interactive
        $controller->interactive = true;

        return $controller;
    }
}
