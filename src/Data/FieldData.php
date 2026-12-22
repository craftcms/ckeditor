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
use Embed\Http\Crawler;
use GuzzleHttp\Client as GuzzleClient;
use Illuminate\Support\Collection;
use IteratorAggregate;
use SplDoublyLinkedList;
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
     * Stores the owner element (index 0) and parsed chunks (index 1) inside an SplDoublyLinkedList
     * so PHP’s == / != comparison does not recurse into them (Element -> FieldData -> Element,
     * Entry chunk -> FieldData, or nested Entry -> owner).
     *
     * @var SplDoublyLinkedList<ElementInterface|Collection<BaseChunk>|null>
     */
    private SplDoublyLinkedList $state;

    private bool $loadedEntries = false;

    private bool $rendered = false;

    /**
     * {@inheritdoc}
     *
     * @noinspection PhpMissingParentConstructorInspection
     */
    public function __construct(string $content, ?int $siteId = null, private readonly ?Field $field = null)
    {
        $this->rawContent = $content;
        $this->siteId = $siteId;

        $this->initState();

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
        $this->state[0] = $owner;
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
        $exclude = array_map(fn (string $name) => "\0".self::class."\0$name", ['state', 'loadedEntries']);

        return array_values(array_diff(array_keys((array) $this), $exclude));
    }

    public function __wakeup(): void
    {
        $this->initState();
    }

    /**
     * Gives the copy its own owner and chunks slots, so setting either copy’s owner or parsing it doesn’t affect the other.
     */
    public function __clone()
    {
        $this->state = clone $this->state;
    }

    private function initState(): void
    {
        $this->state = new SplDoublyLinkedList;
        $this->state->push(null); // 0: owner
        $this->state->push(null); // 1: chunks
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
        /** @var Collection<BaseChunk> $chunks */
        $chunks = $this->state[1];

        if ($enabledEntriesOnly) {
            $this->loadEntries();

            return $chunks->filter(fn (BaseChunk $chunk) => (
                ! $chunk instanceof Entry ||
                $chunk->getEntry()?->getStatus() === EntryElement::STATUS_LIVE
            ));
        }

        return $chunks;
    }

    private function parse(): void
    {
        if ($this->state[1] !== null) {
            return;
        }

        $content = $this->rawContent;

        if (
            $this->field?->parseEmbeds &&
            (! request()->isCpRequest() || $this->isGqlRequest())
        ) {
            $content = $this->parseEmbeds($content);
        }

        $chunks = Collection::make();
        $this->state[1] = $chunks;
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
                $chunks->push(new Entry((int) $entryId, $this));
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

        $crawler = new Crawler(app(GuzzleClient::class));
        $embed = new Embed($crawler);

        foreach ($urls as $tag => $url) {
            try {
                // Not every URL has embed code; leave those tags as they are
                $code = $embed->get($url)->code;
            } catch (Throwable $e) {
                report($e);

                continue;
            }

            if ($code !== null) {
                $content = str_replace($tag, $code->html, $content);
            }
        }

        return $content;
    }

    private function addContentChunk(string $content): void
    {
        if ($content === '') {
            return;
        }

        /** @var Collection<BaseChunk> $chunks */
        $chunks = $this->state[1];
        $lastChunk = $chunks->last();

        if ($lastChunk instanceof Markup) {
            $lastChunk->rawHtml .= $content;
        } else {
            $chunks->push(new Markup($content, $this->siteId));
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
        /** @var Collection<BaseChunk> $chunks */
        $chunks = $this->state[1];
        $entryChunks = $chunks->filter(fn (BaseChunk $chunk) => $chunk instanceof Entry);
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

        $this->parse();
        /** @var Collection<BaseChunk> $chunks */
        $chunks = $this->state[1];
        $entryChunks = $chunks->filter(fn (BaseChunk $chunk) => $chunk instanceof Entry);
        if ($entryChunks->isNotEmpty()) {
            /** @var ElementInterface|null $owner */
            $owner = $this->state[0];
            // owner() also sets the query's site to the owner's, so skip it if setSiteId() changed the site
            if (isset($owner->id) && $owner->siteId === $this->siteId) {
                // Pass the owner along so the nested entries don't each query for it
                $entries = $this->getEntries()->owner($owner)->indexBy('id')->all();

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
