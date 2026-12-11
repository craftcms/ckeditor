<?php

namespace craftcms\ckeditortests\unit;

use CkeditorTestHelpers;
use Codeception\Attribute\DataProvider;
use Codeception\Test\Unit;
use Craft;
use craft\ckeditor\data\Entry as EntryChunk;
use craft\ckeditor\data\FieldData;
use craft\ckeditor\events\DefineLinkOptionsEvent;
use craft\ckeditor\events\ModifyConfigEvent;
use craft\ckeditor\Field;
use craft\elements\Entry;
use craft\elements\User;
use craft\enums\PropagationMethod;
use craft\htmlfield\events\ModifyPurifierConfigEvent;
use yii\base\Event;

class FieldTest extends Unit
{
    use CkeditorTestHelpers;

    protected function _after(): void
    {
        Event::offAll();
    }

    public function testNormalizesValuesToFieldData(): void
    {
        $field = $this->createCkeditorField();

        $value = $field->normalizeValue('<p>Hello</p>');

        self::assertInstanceOf(FieldData::class, $value);
        self::assertSame('<p>Hello</p>', $value->getRawContent());
    }

    public function testRendersFieldDataWithoutAnElement(): void
    {
        self::assertSame('<p>Hello</p>', (string)$this->createCkeditorField()->normalizeValue('<p>Hello</p>'));
    }

    #[DataProvider('emptyValueProvider')]
    public function testSerializesEmptyValuesAsNull(mixed $value): void
    {
        self::assertNull($this->createCkeditorField()->serializeValue($value, null));
    }

    public static function emptyValueProvider(): array
    {
        return [
            'null' => [null],
            'empty string' => [''],
        ];
    }

    public function testRoundTripsContentThroughAnEntry(): void
    {
        ['section' => $section, 'entryType' => $entryType] = $this->createCkeditorSetup();

        $entry = $this->createEntry($section, $entryType, '<h2>Title</h2><p>Hello <strong>world</strong></p>');

        self::assertSame('<h2>Title</h2><p>Hello <strong>world</strong></p>', (string)$entry->getFieldValue('body'));
    }

    public function testSanitizesUnsafeHtml(): void
    {
        $field = $this->createCkeditorField();

        $serialized = $field->serializeValue('<p onclick="alert(1)">Hello</p><script>alert(1)</script>', null);

        self::assertSame('<p>Hello</p>', $serialized);
    }

    public function testKeepsTheAttributesCkeditorNeeds(): void
    {
        $field = $this->createCkeditorField(['toolbar' => ['bulletedList', 'numberedList', 'link']]);

        $html = '<ol start="3" reversed><li data-list-item-id="a1">One</li></ol><p><a href="https://craftcms.com" target="_blank" rel="noopener" class="btn">Link</a></p>';
        $serialized = $field->serializeValue($html, null);

        foreach (['start="3"', 'reversed', 'data-list-item-id="a1"', 'target="_blank"', 'class="btn"', 'rel="noreferrer noopener"'] as $expected) {
            self::assertStringContainsString($expected, $serialized);
        }
    }

    #[DataProvider('inlineStylesToolbarProvider')]
    public function testKeepsInlineStyles(array $toolbar): void
    {
        $field = $this->createCkeditorField(['toolbar' => $toolbar]);

        $html = '<h2 style="text-align:right;">Title</h2>' .
            '<p style="text-align:center;">Hello <span style="color:#ff0000;">world</span></p>' .
            '<ol style="list-style-type:upper-roman;"><li style="text-align:center;">One</li></ol>' .
            '<ul style="list-style-type:square;"><li>Two</li></ul>';
        $serialized = $field->serializeValue($html, null);

        foreach ([
            '<h2 style="text-align:right;">',
            '<p style="text-align:center;">',
            '<span style="color:#ff0000;">',
            '<li style="text-align:center;">',
        ] as $expected) {
            self::assertStringContainsString($expected, $serialized);
        }
    }

    public static function inlineStylesToolbarProvider(): array
    {
        return [
            'without list buttons' => [['alignment', 'fontColor']],
            'with list buttons' => [['alignment', 'fontColor', 'bulletedList', 'numberedList']],
        ];
    }

    #[DataProvider('createEntryToolbarProvider')]
    public function testOnlyAllowsNestedEntryTagsWhenTheFieldCanCreateEntries(array $toolbar, bool $allowed): void
    {
        $field = $this->createCkeditorField(['toolbar' => $toolbar]);

        $serialized = $field->serializeValue('<p>Hello</p><craft-entry data-entry-id="1"></craft-entry>', null);

        self::assertSame($allowed, str_contains($serialized, '<craft-entry data-entry-id="1">'));
    }

    public static function createEntryToolbarProvider(): array
    {
        return [
            'with createEntry' => [['bold', 'createEntry'], true],
            'without createEntry' => [['bold'], false],
        ];
    }

    public function testLetsPluginsModifyThePurifierConfig(): void
    {
        Event::on(Field::class, Field::EVENT_MODIFY_PURIFIER_CONFIG, function(ModifyPurifierConfigEvent $event) {
            $event->config->set('HTML.ForbiddenElements', ['strong']);
        });

        $field = $this->createCkeditorField();

        self::assertSame('<p>Hello</p>', $field->serializeValue('<p><strong>Hello</strong></p>', null));
    }

    public function testOffersEmailPhoneAndSmsLinks(): void
    {
        $config = $this->editorConfig($this->createCkeditorField(['toolbar' => ['link']]));

        self::assertSame([
            ['id' => 'email', 'label' => 'Email', 'prefixes' => ['mailto:'], 'inputAttributes' => ['inputmode' => 'email']],
            ['id' => 'tel', 'label' => 'Phone', 'prefixes' => ['tel:'], 'inputAttributes' => ['inputmode' => 'tel']],
            ['id' => 'sms', 'label' => 'SMS', 'prefixes' => ['sms:'], 'inputAttributes' => ['inputmode' => 'tel']],
        ], $config['textLinkOptions']);
    }

    #[DataProvider('textLinkProvider')]
    public function testKeepsTextLinks(string $href, string $expected): void
    {
        $field = $this->createCkeditorField(['toolbar' => ['link']]);

        $serialized = $field->serializeValue("<p><a href=\"$href\">Link</a></p>", null);

        self::assertSame("<p><a href=\"$expected\">Link</a></p>", $serialized);
    }

    public static function textLinkProvider(): array
    {
        return [
            'email' => ['mailto:anna@example.com?subject=Hi', 'mailto:anna@example.com?subject=Hi'],
            // HTML Purifier strips everything but digits and + from phone numbers
            'phone' => ['tel:+48 123 456 789', 'tel:+48123456789'],
            'sms' => ['sms:+48600100200', 'sms:+48600100200'],
            'sms with a body' => ['sms:+48600100200?body=Hi%20there', 'sms:+48600100200?body=Hi%20there'],
        ];
    }

    public function testLetsPluginsDisallowSmsLinks(): void
    {
        Event::on(Field::class, Field::EVENT_MODIFY_PURIFIER_CONFIG, function(ModifyPurifierConfigEvent $event) {
            $schemes = $event->config->get('URI.AllowedSchemes');
            unset($schemes['sms']);
            $event->config->set('URI.AllowedSchemes', $schemes);
        });

        $field = $this->createCkeditorField(['toolbar' => ['link']]);

        self::assertSame('<p><a>Link</a></p>', $field->serializeValue('<p><a href="sms:+48600100200">Link</a></p>', null));
    }

    public function testLetsPluginsRemoveAndReorderTextLinkOptions(): void
    {
        Event::on(Field::class, Field::EVENT_DEFINE_LINK_OPTIONS, function(DefineLinkOptionsEvent $event) {
            // leaves a gap in the keys, which must not turn the list into a JS object
            $options = array_filter($event->textLinkOptions, fn(array $option) => $option['id'] !== 'email');
            $event->textLinkOptions = array_reverse($options, true);
        });

        $config = $this->editorConfig($this->createCkeditorField(['toolbar' => ['link']]));

        self::assertSame(['sms', 'tel'], array_column($config['textLinkOptions'], 'id'));
        self::assertTrue(array_is_list($config['textLinkOptions']));
    }

    public function testPreservesPageBreaks(): void
    {
        $field = $this->createCkeditorField(['toolbar' => ['pageBreak']]);

        $html = '<p>One</p><div class="page-break" style="page-break-after:always;"><span style="display:none;">&nbsp;</span></div><p>Two</p>';

        self::assertSame($html, $field->serializeValue($html, null));
    }

    public function testSavesNestedEntriesWithTheirOwner(): void
    {
        [
            'field' => $field,
            'section' => $section,
            'entryType' => $entryType,
            'nestedEntryType' => $nestedEntryType,
        ] = $this->createCkeditorSetup(withNestedEntries: true);

        $owner = $this->createEntry($section, $entryType, '<p>Intro</p>');
        $nested = $this->createNestedEntry($owner, $field, $nestedEntryType, 'A quote');

        $owner->setFieldValue('body', sprintf('<p>Intro</p><craft-entry data-entry-id="%s"></craft-entry>', $nested->id));
        self::assertTrue(Craft::$app->getElements()->saveElement($owner));

        $nested = Entry::find()->id($nested->id)->status(null)->one();

        self::assertSame($field->id, $nested->fieldId);
        self::assertSame($owner->id, $nested->primaryOwnerId);
        self::assertSame($owner->id, $nested->getOwner()->id);
    }

    public function testDoesntCopyNestedEntriesPastedIntoAFieldThatCantCreateEntries(): void
    {
        [
            'field' => $field,
            'section' => $section,
            'entryType' => $entryType,
            'nestedEntryType' => $nestedEntryType,
        ] = $this->createCkeditorSetup(['toolbar' => ['bold']], withNestedEntries: true);

        $source = $this->createEntry($section, $entryType, '<p>Source</p>', 'Source');
        $nested = $this->createNestedEntry($source, $field, $nestedEntryType, 'A quote');
        $target = $this->createEntry($section, $entryType, '<p>Target</p>', 'Target');

        $target->setFieldValue('body', sprintf('<p>Target</p><craft-entry data-entry-id="%s"></craft-entry>', $nested->id));
        self::assertTrue(Craft::$app->getElements()->saveElement($target));

        self::assertSame('<p>Target</p>', Entry::find()->id($target->id)->one()->getFieldValue('body')->getRawContent());
        self::assertSame([$nested->id], array_map('intval', Entry::find()->fieldId($field->id)->status(null)->ids()));
    }

    public function testManagesNestedEntriesWithTheFieldsCurrentSettings(): void
    {
        ['field' => $field] = $this->createCkeditorSetup(withNestedEntries: true);
        self::assertSame(PropagationMethod::All, Field::entryManager($field)->propagationMethod);

        $field->translationMethod = Field::TRANSLATION_METHOD_SITE;
        self::assertTrue(Craft::$app->getFields()->saveField($field));

        self::assertSame(PropagationMethod::None, Field::entryManager(Craft::$app->getFields()->getFieldById($field->id))->propagationMethod);
    }

    public function testCopiesTheNestedEntriesOfAFieldWithMultipleInstancesOnce(): void
    {
        $nestedEntryType = $this->createEntryType('quote');
        $field = $this->createCkeditorField([
            'toolbar' => ['bold', 'createEntry'],
            'entryTypes' => [$nestedEntryType],
        ]);
        $entryType = $this->createEntryType('page', [$field, 'body2' => $field]);

        $owner = $this->createEntry($this->createSection($entryType), $entryType, '<p>Intro</p>');
        $first = $this->createNestedEntry($owner, $field, $nestedEntryType, 'First');
        $second = $this->createNestedEntry($owner, $field, $nestedEntryType, 'Second');
        $owner->setFieldValue('body', sprintf('<craft-entry data-entry-id="%s"></craft-entry>', $first->id));
        $owner->setFieldValue('body2', sprintf('<craft-entry data-entry-id="%s"></craft-entry>', $second->id));
        self::assertTrue(Craft::$app->getElements()->saveElement($owner));

        $duplicate = Entry::find()->id(Craft::$app->getElements()->duplicateElement($owner)->id)->one();
        $entryIds = fn(string $handle) => array_map('intval', $duplicate->getFieldValue($handle)->getChunks(false)
            ->filter(fn($chunk) => $chunk instanceof EntryChunk)
            ->map(fn(EntryChunk $chunk) => $chunk->entryId)
            ->all());
        $ownedIds = array_map('intval', Entry::find()->ownerId($duplicate->id)->fieldId($field->id)->status(null)->ids());
        sort($ownedIds);

        self::assertCount(2, $ownedIds);
        self::assertSame($ownedIds, [...$entryIds('body'), ...$entryIds('body2')]);
        self::assertSame(4, (int)Entry::find()->fieldId($field->id)->status(null)->count());
    }

    public function testDeletesNestedEntriesAlongWithTheirOwner(): void
    {
        [
            'field' => $field,
            'section' => $section,
            'entryType' => $entryType,
            'nestedEntryType' => $nestedEntryType,
        ] = $this->createCkeditorSetup(withNestedEntries: true);

        $owner = $this->createEntry($section, $entryType, '<p>Intro</p>');
        $nested = $this->createNestedEntry($owner, $field, $nestedEntryType, 'A quote');
        $owner->setFieldValue('body', sprintf('<craft-entry data-entry-id="%s"></craft-entry>', $nested->id));
        self::assertTrue(Craft::$app->getElements()->saveElement($owner));

        self::assertTrue(Craft::$app->getElements()->deleteElement($owner));
        self::assertFalse(Entry::find()->id($nested->id)->status(null)->exists());
    }

    /**
     * Returns the config the field passes to CKEditor when its input is rendered.
     */
    private function editorConfig(Field $field): array
    {
        $config = null;
        Event::on(Field::class, Field::EVENT_MODIFY_CONFIG, function(ModifyConfigEvent $event) use (&$config) {
            $config = $event->baseConfig;
        });

        Craft::$app->getUser()->setIdentity(User::find()->admin()->one());
        try {
            $field->getInputHtml(null, null);
        } finally {
            Craft::$app->getUser()->setIdentity(null);
        }

        return $config;
    }
}
