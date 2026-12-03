<?php

namespace craftcms\ckeditortests\unit;

use Codeception\Attribute\DataProvider;
use Codeception\Test\Unit;
use Craft;
use craft\ckeditor\console\controllers\ConvertController;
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
        };

        // Tests have no terminal attached, so it would otherwise default to non-interactive
        $controller->interactive = true;

        return $controller;
    }
}
