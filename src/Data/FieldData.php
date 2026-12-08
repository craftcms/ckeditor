<?php

/**
 * @link https://craftcms.com/
 *
 * @copyright Copyright (c) Pixel & Tonic, Inc.
 * @license MIT
 */

declare(strict_types=1);

namespace CraftCms\Ckeditor\Data;

use ArrayIterator;
use Countable;
use CraftCms\Ckeditor\Field;
use CraftCms\Cms\Element\Contracts\ElementInterface;
use CraftCms\Cms\Element\Queries\EntryQuery;
use CraftCms\Cms\Entry\Elements\Entry as EntryElement;
use CraftCms\Cms\Http\Controllers\Gql\ApiController as GqlApiController;
use CraftCms\Cms\Support\Html;
use CraftCms\HtmlField\HtmlFieldData;
use Embed\Embed;
use Embed\Extractor;
use Embed\Http\Crawler;
use GuzzleHttp\Client as GuzzleClient;
use Illuminate\Support\Collection;
use IteratorAggregate;
use Throwable;
use Traversable;
use Twig\Markup as TwigMarkup;

/**
 * Stores the data for CKEditor fields.
 *
 * @author Pixel & Tonic, Inc. <support@pixelandtonic.com>
 *
 * @since 4.1.0
 */
class FieldData extends HtmlFieldData implements Countable, IteratorAggregate
{
    /**
     * @var Collection<BaseChunk>
     */
    private Collection $chunks;

    private bool $loadedEntries = false;

    private bool $rendered = false;

    private ?ElementInterface $owner = null;

    /**
     * {@inheritdoc}
     *
     * @noinspection PhpMissingParentConstructorInspection
     */
    public function __construct(string $content, ?int $siteId = null, private readonly ?Field $field = null)
    {
        $this->rawContent = $content;
        $this->siteId = $siteId;

        // Initialize Twig\Markup's properties, as Twig's escaper may read them before the content is rendered
        TwigMarkup::__construct('', 'UTF-8');
    }

    public function __toString(): string
    {
        $this->render();

        return parent::__toString();
    }

    /**
     * Returns a plain Markup object with the given content, so Twig 3.31+’s `|trim` filter doesn’t clone the field data.
     *
     * @internal
     */
    public function withContent(string $content): TwigMarkup
    {
        return new TwigMarkup($content, 'UTF-8');
    }

    public function __get(string $name)
    {
        return match ($name) {
            'chunks' => $this->getChunks(),
            'entries' => $this->getEntries(),
            default => parent::__get($name),
        };
    }

    public function getSiteId(): ?int
    {
        return $this->siteId;
    }

    public function setSiteId(int $siteId): void
    {
        $this->siteId = $siteId;
    }

    /**
     * Sets the element that owns the field value.
     *
     * @internal
     */
    public function setOwner(ElementInterface $owner): void
    {
        $this->owner = $owner;
    }

    /**
     * Excludes the owner element and the parsed chunks from serialization (e.g. when caching the field value).
     * Nested entries loaded via the owner reference it too, and it may not be serializable.
     * An unserialized copy parses its content and loads its nested entries again.
     *
     * @return string[]
     */
    public function __sleep(): array
    {
        $exclude = array_map(fn (string $name) => "\0".self::class."\0$name", ['owner', 'chunks', 'loadedEntries']);

        return array_values(array_diff(array_keys((array) $this), $exclude));
    }

    public function getIterator(): Traversable
    {
        return new ArrayIterator($this->getChunks()->all());
    }

    public function count(): int
    {
        return $this->getChunks()->count();
    }

    public function jsonSerialize(): mixed
    {
        $this->render();

        return parent::jsonSerialize();
    }

    /**
     * Returns a collection of the content chunks.
     *
     * @return Collection<BaseChunk>
     */
    public function getChunks(bool $enabledEntriesOnly = true): Collection
    {
        $this->parse();

        if ($enabledEntriesOnly) {
            $this->loadEntries();

            return $this->chunks->filter(fn (BaseChunk $chunk) => (
                ! $chunk instanceof Entry ||
                $chunk->getEntry()?->getStatus() === EntryElement::STATUS_LIVE
            ));
        }

        return $this->chunks;
    }

    private function parse(): void
    {
        if (isset($this->chunks)) {
            return;
        }

        $content = $this->rawContent;

        if (
            $this->field?->parseEmbeds &&
            (! request()->isCpRequest() || $this->isGqlRequest())
        ) {
            $content = $this->parseEmbeds($content);
        }

        $this->chunks = Collection::make();
        $offset = 0;

        while (($pos = stripos($content, '<craft-entry', $offset)) !== false) {
            $gtPos = strpos($content, '>', $pos + 12);
            if ($gtPos === false) {
                break;
            }

            $this->addContentChunk(substr($content, $offset, $pos - $offset));

            $attributes = Html::parseTagAttributes($content, $pos);
            $entryId = $attributes['data-entry-id'] ?? null;
            if (! empty($entryId)) {
                $this->chunks->push(new Entry((int) $entryId, $this));
            }

            $offset = $gtPos + 1;

            $closePos = stripos($content, '</craft-entry>', $offset);
            if ($closePos !== false) {
                $offset = $closePos + 14;
            }
        }

        $this->addContentChunk($offset ? substr($content, $offset) : $content);
    }

    private function isGqlRequest(): bool
    {
        try {
            return request()->route()?->getController() instanceof GqlApiController;
        } catch (Throwable) {
            return false;
        }
    }

    private function parseEmbeds(string $content): string
    {
        $offset = 0;
        $urls = [];

        while (($pos = stripos($content, '<oembed', $offset)) !== false) {
            $gtPos = strpos($content, '>', $pos + 7);
            if ($gtPos === false) {
                break;
            }

            $endPos = $gtPos + 1;
            $closePos = stripos($content, '</oembed>', $endPos);
            if ($closePos !== false) {
                $endPos = $closePos + 9;
            }

            $tag = substr($content, $pos, $endPos - $pos);
            if (! isset($urls[$tag])) {
                $attributes = Html::parseTagAttributes($content, $pos);
                if (! empty($attributes['url'])) {
                    $urls[$tag] = $attributes['url'];
                }
            }

            $offset = $endPos;
        }

        if (empty($urls)) {
            return $content;
        }

        $crawler = new Crawler(new GuzzleClient);
        $embed = new Embed($crawler);

        try {
            $infos = $embed->getMulti(...$urls);
            $html = array_map(fn (Extractor $info) => $info->code->html, $infos);

            return str_replace(array_keys($urls), $html, $content);
        } catch (Throwable $e) {
            report($e);

            return $content;
        }
    }

    private function addContentChunk(string $content): void
    {
        if ($content === '') {
            return;
        }

        $lastChunk = $this->chunks->last();

        if ($lastChunk instanceof Markup) {
            $lastChunk->rawHtml .= $content;
        } else {
            $this->chunks->push(new Markup($content, $this->siteId));
        }
    }

    /**
     * Returns an entry query prepped to fetch the nested entries.
     *
     * @since 4.8.0
     */
    public function getEntries(): EntryQuery
    {
        $this->parse();
        $entryChunks = $this->chunks->filter(fn (BaseChunk $chunk) => $chunk instanceof Entry);
        $entryIds = $entryChunks->map(fn (Entry $chunk) => $chunk->entryId)->all();
        $query = EntryElement::find();

        if (! empty($entryIds)) {
            $query
                ->id($entryIds)
                ->siteId($this->siteId)
                ->status(null)
                ->drafts(null)
                ->revisions(null)
                ->trashed(null);

            if (request()->isPreview()) {
                $query->withProvisionalDrafts();
            }
        } else {
            $query->id(false);
        }

        return $query;
    }

    public function loadEntries(): void
    {
        if ($this->loadedEntries) {
            return;
        }

        $entryChunks = $this->chunks->filter(fn (BaseChunk $chunk) => $chunk instanceof Entry);
        if ($entryChunks->isNotEmpty()) {
            // owner() also sets the query's site to the owner's, so skip it if setSiteId() changed the site
            if (isset($this->owner->id) && $this->owner->siteId === $this->siteId) {
                // Pass the owner along so the nested entries don't each query for it
                $entries = $this->getEntries()->owner($this->owner)->indexBy('id')->all();

                // Content saved outside of Craft can reference entries the owner doesn't own
                $missingIds = $entryChunks
                    ->map(fn (Entry $chunk) => $chunk->entryId)
                    ->reject(fn (int $id) => isset($entries[$id]))
                    ->unique()
                    ->values()
                    ->all();
                if (! empty($missingIds)) {
                    $entries += $this->getEntries()->id($missingIds)->indexBy('id')->all();
                }
            } else {
                $entries = $this->getEntries()->indexBy('id')->all();
            }

            $entryChunks->each(function (Entry $chunk) use ($entries) {
                $chunk->setEntry($entries[$chunk->entryId] ?? null);
            });
        }

        $this->loadedEntries = true;
    }

    private function render(): void
    {
        if ($this->rendered) {
            return;
        }

        $content = $this->getChunks()->map(fn (BaseChunk $chunk) => $chunk->getHtml())->join('');
        TwigMarkup::__construct($content, 'UTF-8');

        $this->rendered = true;
    }
}
