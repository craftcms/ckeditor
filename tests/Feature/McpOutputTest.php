<?php

declare(strict_types=1);

use CraftCms\Cms\Entry\Elements\Entry;
use CraftCms\Cms\Mcp\Public\ElementSerializer as PublicElementSerializer;
use CraftCms\Cms\Mcp\Serializers\ElementSerializer;
use CraftCms\Cms\Mcp\Settings;
use CraftCms\Cms\Support\Facades\Elements;
use CraftCms\Cms\User\Elements\User;

beforeEach(function () {
    // MCP tools check permissions for the request’s user
    $user = User::first();
    request()->setUserResolver(fn () => $user);

    [
        'field' => $this->field,
        'section' => $section,
        'entryType' => $entryType,
        'nestedEntryType' => $nestedEntryType,
    ] = createCkeditorSetup(withNestedEntries: true);

    $owner = createEntry($section, $entryType, '<p>Intro</p>');
    $this->live = createNestedEntry($owner, $this->field, $nestedEntryType, 'Live quote');
    $this->disabled = createNestedEntry($owner, $this->field, $nestedEntryType, 'Disabled quote');
    $this->disabled->enabled = false;
    expect(Elements::saveElement($this->disabled))->toBeTrue();

    $owner->setFieldValue('body', sprintf(
        '<p>Intro</p><craft-entry data-entry-id="%s"></craft-entry><p>Middle</p><craft-entry data-entry-id="%s"></craft-entry><p>Outro</p>',
        $this->live->id,
        $this->disabled->id,
    ));
    expect(Elements::saveElement($owner))->toBeTrue();

    $this->owner = Entry::find()->id($owner->id)->status(null)->one();
});

function setPublicMcpSettings(array $settings): void
{
    app()->instance(Settings::class, new Settings($settings));
}

it('annotates nested entry tags when all fields are returned', function () {
    $body = app(ElementSerializer::class)->serialize($this->owner, fields: null)['body'];

    expect($body)->toBe(sprintf(
        '<p>Intro</p><craft-entry data-entry-id="%s" data-entry-type="quote" data-entry-status="live"></craft-entry><p>Middle</p><craft-entry data-entry-id="%s" data-entry-type="quote" data-entry-status="disabled"></craft-entry><p>Outro</p>',
        $this->live->id,
        $this->disabled->id,
    ));
});

it('returns markup and expanded nested entry chunks when the field is requested', function () {
    $body = app(ElementSerializer::class)->serialize($this->owner, fields: ['body'])['body'];

    expect($body)->toHaveCount(5)
        ->and($body[0])->toBe(['type' => 'markup', 'html' => '<p>Intro</p>'])
        ->and($body[1]['type'])->toBe('entry')
        ->and($body[1]['entry']['id'])->toBe($this->live->id)
        ->and($body[1]['entry']['title'])->toBe('Live quote')
        ->and($body[2])->toBe(['type' => 'markup', 'html' => '<p>Middle</p>'])
        ->and($body[3]['entry']['id'])->toBe($this->disabled->id)
        ->and($body[4])->toBe(['type' => 'markup', 'html' => '<p>Outro</p>']);
});

it('removes all nested entry tags on the public server when the field isn’t approved', function () {
    setPublicMcpSettings(['publicNestedEntryFieldHandles' => []]);

    $body = app(PublicElementSerializer::class)->serialize($this->owner, fields: null)['body'];

    expect($body)->toBe('<p>Intro</p><p>Middle</p><p>Outro</p>');
});

it('only returns live nested entries on the public server when the field is approved', function () {
    setPublicMcpSettings(['publicNestedEntryFieldHandles' => ['body']]);

    $body = app(PublicElementSerializer::class)->serialize($this->owner, fields: null)['body'];

    expect($body)->toBe(sprintf(
        '<p>Intro</p><craft-entry data-entry-id="%s" data-entry-type="quote" data-entry-status="live"></craft-entry><p>Middle</p><p>Outro</p>',
        $this->live->id,
    ));
});

it('removes tags for entries from unapproved fields on the public server', function () {
    $other = createCkeditorField(['entryTypes' => [['uid' => $this->live->getType()->uid]]], 'other');
    $foreign = createNestedEntry($this->owner, $other, $this->live->getType(), 'Foreign quote');

    $this->owner->setFieldValue('body', sprintf(
        '<p>Intro</p><craft-entry data-entry-id="%s"></craft-entry><craft-entry data-entry-id="%s"></craft-entry>',
        $this->live->id,
        $foreign->id,
    ));
    setPublicMcpSettings(['publicNestedEntryFieldHandles' => ['body']]);

    $body = app(PublicElementSerializer::class)->serialize($this->owner, fields: null)['body'];

    expect($body)->toBe(sprintf(
        '<p>Intro</p><craft-entry data-entry-id="%s" data-entry-type="quote" data-entry-status="live"></craft-entry>',
        $this->live->id,
    ));
});

it('returns inactive nested entries on the public server when they’re allowed', function () {
    setPublicMcpSettings(['publicNestedEntryFieldHandles' => ['body'], 'publicAllowInactive' => true]);

    $body = app(PublicElementSerializer::class)->serialize($this->owner, fields: null)['body'];

    expect($body)->toBe(sprintf(
        '<p>Intro</p><craft-entry data-entry-id="%s" data-entry-type="quote" data-entry-status="live"></craft-entry><p>Middle</p><craft-entry data-entry-id="%s" data-entry-type="quote" data-entry-status="disabled"></craft-entry><p>Outro</p>',
        $this->live->id,
        $this->disabled->id,
    ));
});

it('doesn’t store the MCP-only nested entry attributes', function () {
    // The sanitizer would remove them anyway
    $this->field->sanitizeHtml = false;

    $html = sprintf(
        '<p>Intro</p><craft-entry data-entry-id="%s" data-entry-type="quote" data-entry-status="live"></craft-entry>',
        $this->live->id,
    );

    expect($this->field->serializeValue($html, $this->owner))
        ->toBe(sprintf('<p>Intro</p><craft-entry data-entry-id="%s"></craft-entry>', $this->live->id));
});
