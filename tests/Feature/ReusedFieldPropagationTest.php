<?php

declare(strict_types=1);

use CraftCms\Cms\Element\Events\ElementSaving;
use CraftCms\Cms\Element\Validation\ElementRules;
use CraftCms\Cms\Entry\Data\EntryType;
use CraftCms\Cms\Entry\Elements\Entry;
use CraftCms\Cms\FieldLayout\FieldLayout;
use CraftCms\Cms\FieldLayout\LayoutElements\CustomField;
use CraftCms\Cms\FieldLayout\LayoutElements\Entries\EntryTitleField;
use CraftCms\Cms\Support\Facades\Drafts;
use CraftCms\Cms\Support\Facades\Elements;
use CraftCms\Cms\Support\Facades\EntryTypes;
use CraftCms\Cms\Support\Facades\Fields;
use CraftCms\Cms\Support\Facades\Sites;
use CraftCms\Cms\Support\Str;
use CraftCms\Cms\User\Models\User;
use Illuminate\Support\Facades\Event;

/**
 * One CKEditor field used twice in a layout (`body` and `relatedIntro`), on two sites with the same language.
 */
beforeEach(function () {
    $this->actingAs(User::first(), 'craft');

    $this->siteIds = [
        Sites::getPrimarySite()->id,
        createSecondSite(language: Sites::getPrimarySite()->language)->id,
    ];
    $this->nestedEntryType = createEntryType('quote');
});

/**
 * Creates the field, and a section whose entry type uses it twice.
 */
function setUpReusedField(object $test, string $translationMethod, bool $required = false): void
{
    $field = createCkeditorField([
        'translationMethod' => $translationMethod,
        'toolbar' => ['createEntry'],
        'entryTypes' => [['uid' => $test->nestedEntryType->uid]],
    ]);
    $test->field = Fields::getFieldById($field->id);

    $entryType = new EntryType(['name' => 'Page', 'handle' => 'page']);
    $entryType->setFieldLayout(FieldLayout::createFromConfig([
        'type' => Entry::class,
        'tabs' => [
            [
                'name' => 'Content',
                'elements' => [
                    ['type' => EntryTitleField::class, 'uid' => Str::uuid()->toString()],
                    ...array_map(fn (?string $handle) => array_filter([
                        'type' => CustomField::class,
                        'uid' => Str::uuid()->toString(),
                        'fieldUid' => $test->field->uid,
                        'handle' => $handle,
                        'required' => $required,
                    ]), [null, 'relatedIntro']),
                ],
            ],
        ],
    ]));
    expect(EntryTypes::saveEntryType($entryType))->toBeTrue();
    $test->entryType = EntryTypes::getEntryTypeById($entryType->id);
    $test->section = createSection($test->entryType);

    // Fail instead of hanging if nested entries keep getting duplicated
    $newNestedEntries = 0;
    Event::listen(ElementSaving::class, function (ElementSaving $event) use ($test, &$newNestedEntries) {
        if ($event->isNew && $event->element instanceof Entry && $event->element->fieldId === $test->field->id && ++$newNestedEntries > 20) {
            throw new RuntimeException('Nested entries are being duplicated recursively.');
        }
    });
}

function reusedFieldEmbeds(array $entryIds): string
{
    return implode('', array_map(
        fn (int $id) => sprintf('<craft-entry data-entry-id="%s"></craft-entry>', $id),
        $entryIds,
    ));
}

/**
 * @return int[]
 */
function reusedFieldEntryIds(int $ownerId, int $siteId, string $handle): array
{
    $owner = Entry::find()->id($ownerId)->siteId($siteId)->status(null)->one();
    preg_match_all('/data-entry-id="(\d+)"/', (string) $owner->getFieldValue($handle)?->getRawContent(), $matches);

    return array_map('intval', $matches[1]);
}

/**
 * @return int[]
 */
function reusedFieldOwnedIds(object $test, int $ownerId, int $siteId): array
{
    return Entry::find()->ownerId($ownerId)->fieldId($test->field->id)->siteId($siteId)
        ->status(null)->orderBy('elements.id')->ids();
}

function reusedFieldTrashedCount(object $test): int
{
    return (int) Entry::find()->fieldId($test->field->id)->trashed()->status(null)->siteId('*')->count();
}

it('keeps the nested entries of another instance when saving an empty instance', function () {
    setUpReusedField($this, 'language');
    $owner = createEntry($this->section, $this->entryType);
    $entryIds = [
        createNestedEntry($owner, $this->field, $this->nestedEntryType, 'One')->id,
        createNestedEntry($owner, $this->field, $this->nestedEntryType, 'Two')->id,
    ];

    $owner->setFieldValue('body', reusedFieldEmbeds($entryIds));
    $owner->setFieldValue('relatedIntro', '');
    expect(Elements::saveElement($owner))->toBeTrue();

    foreach ($this->siteIds as $siteId) {
        expect(reusedFieldEntryIds($owner->id, $siteId, 'body'))->toBe($entryIds)
            ->and(reusedFieldEntryIds($owner->id, $siteId, 'relatedIntro'))->toBe([])
            ->and(reusedFieldOwnedIds($this, $owner->id, $siteId))->toBe($entryIds);
    }

    expect(reusedFieldTrashedCount($this))->toBe(0);
});

it('duplicates nested entries once when applying an unpublished draft', function () {
    setUpReusedField($this, 'site', required: true);
    [$siteAId, $siteBId] = $this->siteIds;

    $draft = new Entry(['sectionId' => $this->section->id, 'typeId' => $this->entryType->id, 'siteId' => $siteAId, 'title' => 'Owner']);
    expect(Drafts::saveElementAsDraft($draft, User::first()->id, markAsSaved: false))->toBeTrue();
    $bodyIds = [
        createNestedEntry($draft, $this->field, $this->nestedEntryType, 'One')->id,
        createNestedEntry($draft, $this->field, $this->nestedEntryType, 'Two')->id,
    ];
    $introIds = [createNestedEntry($draft, $this->field, $this->nestedEntryType, 'Three')->id];

    // Apply it with the new content, the way ElementDraftsController::applyDraft() does
    $draft = Entry::find()->id($draft->id)->drafts()->siteId($siteAId)->status(null)->one();
    $draft->setFieldValue('body', reusedFieldEmbeds($bodyIds));
    $draft->setFieldValue('relatedIntro', reusedFieldEmbeds($introIds));
    $draft->ruleset->useScenario(ElementRules::SCENARIO_LIVE);
    $draft->propagateRequired = true;
    $draft->applyingDraft = true;
    expect(Elements::saveElement(element: $draft, crossSiteValidate: true, saveContent: false))->toBeTrue();
    $draft->applyingDraft = false;
    $draft->propagateRequired = false;
    $ownerId = Drafts::applyDraft($draft)->id;

    expect(reusedFieldEntryIds($ownerId, $siteAId, 'body'))->toBe($bodyIds)
        ->and(reusedFieldEntryIds($ownerId, $siteAId, 'relatedIntro'))->toBe($introIds)
        ->and(reusedFieldOwnedIds($this, $ownerId, $siteAId))->toBe([...$bodyIds, ...$introIds]);

    // Site B gets its own copy of each nested entry, with each instance pointing at its copies
    $siteBBodyIds = reusedFieldEntryIds($ownerId, $siteBId, 'body');
    $siteBIntroIds = reusedFieldEntryIds($ownerId, $siteBId, 'relatedIntro');
    expect($siteBBodyIds)->toHaveCount(2)
        ->and($siteBIntroIds)->toHaveCount(1)
        ->and(array_intersect([...$siteBBodyIds, ...$siteBIntroIds], [...$bodyIds, ...$introIds]))->toBe([])
        ->and(reusedFieldOwnedIds($this, $ownerId, $siteBId))->toBe([...$siteBBodyIds, ...$siteBIntroIds])
        ->and(reusedFieldTrashedCount($this))->toBe(0);
});
