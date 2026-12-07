<?php

namespace craftcms\ckeditortests\unit;

use CkeditorTestHelpers;
use Codeception\Test\Unit;
use Craft;
use craft\elements\Entry;
use craft\helpers\Gql as GqlHelper;
use craft\models\GqlSchema;

class GqlTest extends Unit
{
    use CkeditorTestHelpers;

    private Entry $owner;
    private GqlSchema $schema;

    protected function _before(): void
    {
        [
            'field' => $field,
            'section' => $section,
            'entryType' => $entryType,
            'nestedEntryType' => $nestedEntryType,
        ] = $this->createCkeditorSetup(withNestedEntries: true);

        $this->owner = $this->createEntry($section, $entryType, '<p>Intro</p>');
        $nested = $this->createNestedEntry($this->owner, $field, $nestedEntryType, 'A quote');
        $this->owner->setFieldValue('body', '<h2>Hello</h2><p>Some <strong>bold</strong> text</p>' . $this->entryEmbeds($nested->id));
        self::assertTrue(Craft::$app->getElements()->saveElement($this->owner));

        $this->schema = GqlHelper::createFullAccessSchema();
        Craft::$app->getGql()->flushCaches();
    }

    public function testReturnsTheFieldsHtmlMarkdownAndPlainText(): void
    {
        $body = $this->queryBody('html markdown plainText');

        self::assertStringStartsWith('<h2>Hello</h2><p>Some <strong>bold</strong> text</p>', $body['html']);
        self::assertStringStartsWith("## Hello\n\nSome **bold** text", $body['markdown']);
        self::assertStringContainsString('Hello', $body['plainText']);
        self::assertStringContainsString('Some bold text', $body['plainText']);
    }

    public function testReturnsTheFieldsChunks(): void
    {
        $body = $this->queryBody('chunks { __typename ... on CkeditorMarkup { html } ... on quote_Entry { title } }');

        self::assertCount(2, $body['chunks']);
        self::assertSame('<h2>Hello</h2><p>Some <strong>bold</strong> text</p>', $body['chunks'][0]['html']);
        self::assertSame('A quote', $body['chunks'][1]['title']);
    }

    private function queryBody(string $selection): array
    {
        $result = Craft::$app->getGql()->executeQuery($this->schema, sprintf(
            '{ entry(id: %s) { ... on page_Entry { body { %s } } } }',
            $this->owner->id,
            $selection,
        ));

        self::assertArrayNotHasKey('errors', $result, json_encode($result['errors'] ?? null));

        return $result['data']['entry']['body'];
    }
}
