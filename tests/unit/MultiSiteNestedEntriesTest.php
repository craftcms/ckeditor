<?php

namespace craftcms\ckeditortests\unit;

use CkeditorTestHelpers;
use Codeception\Attribute\Skip;
use Codeception\Test\Unit;
use Craft;
use craft\ckeditor\Field;
use craft\elements\Entry;
use craft\elements\User;
use craft\models\Section;

/**
 * Covers nested entries on two sites with different languages.
 */
class MultiSiteNestedEntriesTest extends Unit
{
    use CkeditorTestHelpers;

    private int $primarySiteId;
    private int $secondSiteId;

    protected function _before(): void
    {
        Craft::$app->getUser()->setIdentity(User::find()->admin()->one());

        $this->primarySiteId = Craft::$app->getSites()->getPrimarySite()->id;
        $this->secondSiteId = $this->createSecondSite()->id;
    }

    protected function _after(): void
    {
        Craft::$app->getUser()->setIdentity(null);
    }

    // Fields that aren’t translatable

    public function testSharesNestedEntriesAcrossSites(): void
    {
        ['owner' => $owner, 'nested' => $nested] = $this->createMultiSiteOwner(Field::TRANSLATION_METHOD_NONE);

        self::assertSame([$nested->id], $this->siteEntryIds($owner, $this->secondSiteId));
        self::assertSame('Original', $this->siteNestedEntry($nested->id, $this->secondSiteId)?->title);
    }

    public function testAppliesContentChangesOnOneSiteToEverySite(): void
    {
        ['owner' => $owner, 'nested' => $nested] = $this->createMultiSiteOwner(Field::TRANSLATION_METHOD_NONE);

        $secondSiteOwner = $this->ownerForSite($owner, $this->secondSiteId);
        $secondSiteOwner->setFieldValue('body', $this->siteBody('Changed', $nested->id));
        self::assertTrue(Craft::$app->getElements()->saveElement($secondSiteOwner));

        self::assertStringContainsString('<p>Changed</p>', $this->ownerForSite($owner, $this->primarySiteId)->getFieldValue('body')->getRawContent());
    }

    // Fields translated per site

    public function testKeepsEachSitesContentAndNestedEntriesSeparate(): void
    {
        ['owner' => $owner, 'nested' => $nested] = $this->createMultiSiteOwner(Field::TRANSLATION_METHOD_SITE);

        self::assertSame([$nested->id], $this->siteEntryIds($owner, $this->primarySiteId));
        self::assertSame([], $this->siteEntryIds($owner, $this->secondSiteId));
        self::assertNull($this->siteNestedEntry($nested->id, $this->secondSiteId));
    }

    public function testDoesntApplyContentChangesOnOneSiteToTheOthers(): void
    {
        ['owner' => $owner, 'nested' => $nested] = $this->createMultiSiteOwner(Field::TRANSLATION_METHOD_SITE);

        $secondSiteOwner = $this->ownerForSite($owner, $this->secondSiteId);
        $secondSiteOwner->setFieldValue('body', $this->siteBody('Zweite'));
        self::assertTrue(Craft::$app->getElements()->saveElement($secondSiteOwner));

        self::assertSame($this->siteBody('Intro', $nested->id), $this->ownerForSite($owner, $this->primarySiteId)->getFieldValue('body')->getRawContent());
    }

    public function testCopiesContentToAnotherSiteWithItsOwnCopiesOfTheNestedEntries(): void
    {
        ['owner' => $owner, 'nested' => $nested] = $this->createMultiSiteOwner(Field::TRANSLATION_METHOD_SITE);

        $this->copyBodyToSecondSite($owner);

        $entryIds = $this->siteEntryIds($owner, $this->secondSiteId);
        $copy = $this->siteNestedEntry($entryIds[0], $this->secondSiteId);

        self::assertCount(1, $entryIds);
        self::assertNotSame($nested->id, $entryIds[0]);
        self::assertSame('Original', $copy?->title);
        self::assertSame($owner->id, $copy?->primaryOwnerId);
        // The source site is left alone
        self::assertSame([$nested->id], $this->siteEntryIds($owner, $this->primarySiteId));
    }

    public function testCopiesContentWithoutNestedEntriesAsIs(): void
    {
        $setup = $this->createCkeditorSetup(['translationMethod' => Field::TRANSLATION_METHOD_SITE]);
        $owner = $this->createEntry($setup['section'], $setup['entryType'], '<p>Hello <strong>world</strong></p>');

        $this->copyBodyToSecondSite($owner);

        self::assertSame('<p>Hello <strong>world</strong></p>', $this->ownerForSite($owner, $this->secondSiteId)->getFieldValue('body')->getRawContent());
    }

    // Unpublished drafts

    public function testGivesEachSiteExactlyOneCopyOfANestedEntryAddedBeforeTheFirstSave(): void
    {
        ['field' => $field, 'section' => $section, 'entryType' => $entryType, 'nestedEntryType' => $nestedEntryType]
            = $this->createCkeditorSetup(['translationMethod' => Field::TRANSLATION_METHOD_SITE], withNestedEntries: true);

        // A fresh entry starts as an unpublished draft, which the editor autosaves to every site
        $entry = $this->createUnpublishedDraft($section);

        $nested = $this->createNestedEntry($entry, $field, $nestedEntryType, 'Added');
        $draft = $this->ownerForSite($entry, $this->primarySiteId, drafts: true);
        $draft->setFieldValue('body', $this->siteBody('Intro', $nested->id));
        $draft->propagateAll = true;
        self::assertTrue(Craft::$app->getElements()->saveElement($draft));

        // Then it’s fully saved
        $draft = $this->ownerForSite($entry, $this->primarySiteId, drafts: true);
        $draft->propagateAll = true;
        $owner = Craft::$app->getDrafts()->applyDraft($draft);

        $this->assertEachSiteHasOneCopy($owner, $field, 'Added');
        self::assertNotSame($this->siteEntryIds($owner, $this->primarySiteId), $this->siteEntryIds($owner, $this->secondSiteId));
    }

    #[Skip('5.x bug: after applying the draft, the second site’s content points at a different nested entry than the one the site owns')]
    public function testKeepsEachSitesCopyOfANestedEntryWhenLaterSavesDontPostTheField(): void
    {
        ['field' => $field, 'section' => $section, 'entryType' => $entryType, 'nestedEntryType' => $nestedEntryType]
            = $this->createCkeditorSetup(['translationMethod' => Field::TRANSLATION_METHOD_SITE], withNestedEntries: true);

        $entry = $this->createUnpublishedDraft($section);

        $nested = $this->createNestedEntry($entry, $field, $nestedEntryType, 'Added');
        $draft = $this->ownerForSite($entry, $this->primarySiteId, drafts: true);
        $draft->setFieldValue('body', $this->siteBody('Intro', $nested->id));
        $draft->propagateAll = true;
        self::assertTrue(Craft::$app->getElements()->saveElement($draft));

        // The editor only posts changed values, so the next autosave doesn’t include the field
        $draft = $this->ownerForSite($entry, $this->primarySiteId, drafts: true);
        $draft->title = 'Fresh (edited)';
        $draft->propagateAll = true;
        self::assertTrue(Craft::$app->getElements()->saveElement($draft));

        // Neither does the full save
        $draft = $this->ownerForSite($entry, $this->primarySiteId, drafts: true);
        $draft->propagateAll = true;
        $owner = Craft::$app->getDrafts()->applyDraft($draft);

        $this->assertEachSiteHasOneCopy($owner, $field, 'Added');
        self::assertNotSame([$nested->id], $this->siteEntryIds($owner, $this->secondSiteId));
    }

    public function testDoesntCopyNestedEntriesToOtherSitesWhenAutosavingARequiredField(): void
    {
        ['field' => $field, 'section' => $section, 'entryType' => $entryType, 'nestedEntryType' => $nestedEntryType]
            = $this->createCkeditorSetup(['translationMethod' => Field::TRANSLATION_METHOD_SITE], withNestedEntries: true);

        $entryType->getFieldLayout()->getCustomFieldElements()[0]->required = true;
        self::assertTrue(Craft::$app->getEntries()->saveEntryType($entryType));

        $entry = $this->createUnpublishedDraft($section);
        $nested = $this->createNestedEntry($entry, $field, $nestedEntryType, 'Added');

        // An autosave that only saves the draft’s own site
        $draft = $this->ownerForSite($entry, $this->primarySiteId, drafts: true);
        $draft->setFieldValue('body', $this->siteBody('Intro', $nested->id));
        self::assertTrue(Craft::$app->getElements()->saveElement($draft, false));

        self::assertNull($this->ownerForSite($entry, $this->secondSiteId, drafts: true)->getFieldValue('body'));
        self::assertSame([], Entry::find()->ownerId($entry->id)->fieldId($field->id)->siteId($this->secondSiteId)->drafts(null)->status(null)->ids());
    }

    /**
     * Creates the CKEditor setup with the given translation method, plus an owner whose primary site content has a nested entry.
     */
    private function createMultiSiteOwner(string $translationMethod): array
    {
        $setup = $this->createCkeditorSetup(['translationMethod' => $translationMethod], withNestedEntries: true);
        $owner = $this->createEntry($setup['section'], $setup['entryType'], '<p>Intro</p>');
        $nested = $this->createNestedEntry($owner, $setup['field'], $setup['nestedEntryType'], 'Original');
        $owner->setFieldValue('body', $this->siteBody('Intro', $nested->id));
        self::assertTrue(Craft::$app->getElements()->saveElement($owner));

        return [...$setup, 'owner' => $owner, 'nested' => $nested];
    }

    private function createUnpublishedDraft(Section $section): Entry
    {
        $entry = new Entry([
            'sectionId' => $section->id,
            'typeId' => $section->getEntryTypes()[0]->id,
            'title' => 'Fresh',
        ]);
        self::assertTrue(Craft::$app->getDrafts()->saveElementAsDraft($entry, User::find()->admin()->one()->id, markAsSaved: false));

        return $entry;
    }

    private function assertEachSiteHasOneCopy(Entry $owner, Field $field, string $title): void
    {
        foreach ([$this->primarySiteId, $this->secondSiteId] as $siteId) {
            $entryIds = $this->siteEntryIds($owner, $siteId);
            $ownedIds = array_map('intval', Entry::find()->ownerId($owner->id)->fieldId($field->id)->siteId($siteId)->status(null)->ids());

            self::assertCount(1, $entryIds);
            self::assertSame($entryIds, $ownedIds, "Site $siteId");
            self::assertSame($title, $this->siteNestedEntry($entryIds[0], $siteId)?->title);
        }
    }

    /**
     * Copies the body from the primary site to the second one, the way the “Copy value from site” action does.
     */
    private function copyBodyToSecondSite(Entry $owner): void
    {
        $to = $this->ownerForSite($owner, $this->secondSiteId);
        /** @var Field $field */
        $field = $to->getFieldLayout()->getFieldByHandle('body');
        $field->copyCrossSiteValue($this->ownerForSite($owner, $this->primarySiteId), $to);
        self::assertTrue(Craft::$app->getElements()->saveElement($to));
    }

    private function siteBody(string $intro, int ...$entryIds): string
    {
        return "<p>$intro</p>" . $this->entryEmbeds(...$entryIds);
    }

    private function ownerForSite(Entry $owner, int $siteId, bool $drafts = false): ?Entry
    {
        return Entry::find()->id($owner->id)->siteId($siteId)->drafts($drafts ? null : false)->status(null)->one();
    }

    /**
     * Returns the nested entry IDs referenced by the owner’s content on the given site, in order.
     *
     * @return int[]
     */
    private function siteEntryIds(Entry $owner, int $siteId): array
    {
        return $this->embeddedEntryIds($this->ownerForSite($owner, $siteId));
    }

    private function siteNestedEntry(int $id, int $siteId): ?Entry
    {
        return Entry::find()->id($id)->siteId($siteId)->status(null)->one();
    }
}
