<?php

namespace craftcms\ckeditortests\unit;

use CkeditorTestHelpers;
use Codeception\Test\Unit;
use Craft;
use craft\ckeditor\data\Entry as EntryChunk;
use craft\ckeditor\data\FieldData;
use craft\ckeditor\data\Markup;
use craft\ckeditor\Field;
use craft\elements\Entry;
use craft\models\EntryType;

class FieldDataTest extends Unit
{
    use CkeditorTestHelpers;

    private Field $field;
    private EntryType $nestedEntryType;
    private Entry $owner;

    protected function _before(): void
    {
        [
            'field' => $this->field,
            'section' => $section,
            'entryType' => $entryType,
            'nestedEntryType' => $this->nestedEntryType,
        ] = $this->createCkeditorSetup(withNestedEntries: true);

        $this->owner = $this->createEntry($section, $entryType, '<p>Intro</p>');
    }

    public function testSplitsContentIntoMarkupAndEntryChunks(): void
    {
        $nested = $this->createNestedEntry($this->owner, $this->field, $this->nestedEntryType, 'A quote');

        $chunks = $this->bodyWithNestedEntries($nested)->getChunks();

        self::assertCount(3, $chunks);
        self::assertInstanceOf(Markup::class, $chunks[0]);
        self::assertSame('<p>Before</p>', $chunks[0]->getHtml());
        self::assertInstanceOf(EntryChunk::class, $chunks[1]);
        self::assertSame($nested->id, $chunks[1]->getEntry()->id);
        self::assertSame('<p>After</p>', $chunks[2]->getHtml());
    }

    public function testLeavesOutDisabledNestedEntriesByDefault(): void
    {
        $enabled = $this->createNestedEntry($this->owner, $this->field, $this->nestedEntryType, 'Enabled');
        $disabled = $this->createNestedEntry($this->owner, $this->field, $this->nestedEntryType, 'Disabled');
        $disabled->enabled = false;
        self::assertTrue(Craft::$app->getElements()->saveElement($disabled));

        $value = $this->bodyWithNestedEntries($enabled, $disabled);

        $entryIds = fn(bool $enabledOnly) => $value->getChunks($enabledOnly)
            ->filter(fn($chunk) => $chunk instanceof EntryChunk)
            ->map(fn(EntryChunk $chunk) => $chunk->entryId)
            ->values()
            ->all();

        self::assertSame([$enabled->id], $entryIds(true));
        self::assertSame([$enabled->id, $disabled->id], $entryIds(false));
    }

    public function testQueriesItsNestedEntries(): void
    {
        $first = $this->createNestedEntry($this->owner, $this->field, $this->nestedEntryType, 'First');
        $second = $this->createNestedEntry($this->owner, $this->field, $this->nestedEntryType, 'Second');

        $value = $this->bodyWithNestedEntries($first, $second);

        self::assertEqualsCanonicalizing([$first->id, $second->id], $value->getEntries()->ids());
        self::assertEqualsCanonicalizing([$first->id, $second->id], $value->entries->ids());
    }

    public function testReturnsAnEmptyEntryQueryWhenThereAreNoNestedEntries(): void
    {
        $value = $this->bodyWithNestedEntries();

        self::assertSame([], $value->getEntries()->ids());
    }

    public function testCountsAndIteratesOverItsChunks(): void
    {
        $nested = $this->createNestedEntry($this->owner, $this->field, $this->nestedEntryType, 'A quote');

        $value = $this->bodyWithNestedEntries($nested);

        self::assertCount(3, $value);
        self::assertCount(3, iterator_to_array($value));
        self::assertCount(3, $value->chunks);
    }

    public function testRendersNestedEntriesWithinTheContent(): void
    {
        $nested = $this->createNestedEntry($this->owner, $this->field, $this->nestedEntryType, 'A quote');

        $html = (string)$this->bodyWithNestedEntries($nested);

        // tests/_craft/templates/_partials/entry/quote.twig renders the nested entry
        self::assertSame('<p>Before</p><blockquote>A quote</blockquote><p>After</p>', $html);
    }

    public function testSerializesToJsonAsItsRenderedHtml(): void
    {
        $value = $this->bodyWithNestedEntries();

        self::assertSame(json_encode('<p>Before</p><p>After</p>'), json_encode($value));
    }

    public function testComparesFieldValuesAcrossOwners(): void
    {
        $nested = $this->createNestedEntry($this->owner, $this->field, $this->nestedEntryType, 'A quote');

        $first = $this->bodyWithNestedEntries($nested);
        $secondOwner = Entry::find()->id($this->owner->id)->one();
        $second = $secondOwner->getFieldValue('body');

        self::assertTrue($first == $second);
        self::assertFalse($first != $second);

        // Rendering and iterating populates parsed chunks and loads nested entries with their owner
        self::assertSame((string)$first, (string)$second);
        self::assertCount(3, iterator_to_array($first));
        self::assertCount(3, iterator_to_array($second));

        self::assertTrue($first == $second);
        self::assertFalse($first != $second);

        $other = new FieldData('<p>Different</p>', Craft::$app->getSites()->getPrimarySite()->id, $this->field);
        $other->setOwner($this->owner);

        self::assertFalse($first == $other);
        self::assertTrue($first != $other);
    }

    /**
     * Saves the owner with the given nested entries placed between two paragraphs, and returns its field value.
     */
    private function bodyWithNestedEntries(Entry ...$entries): FieldData
    {
        $this->owner->setFieldValue('body', '<p>Before</p>' . implode('', array_map(
            fn(Entry $entry) => sprintf('<craft-entry data-entry-id="%s"></craft-entry>', $entry->id),
            $entries,
        )) . '<p>After</p>');

        self::assertTrue(Craft::$app->getElements()->saveElement($this->owner));

        return Entry::find()->id($this->owner->id)->one()->getFieldValue('body');
    }
}
