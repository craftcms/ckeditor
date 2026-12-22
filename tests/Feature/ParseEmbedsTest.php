<?php

declare(strict_types=1);

use CraftCms\Ckeditor\Data\FieldData;
use GuzzleHttp\Client as GuzzleClient;
use GuzzleHttp\Exception\ConnectException;
use GuzzleHttp\Promise\Create;
use GuzzleHttp\Psr7\Response;
use Psr\Http\Message\RequestInterface;

// Embed checks that each URL's host is public before sending the request, and IP literals skip its DNS lookup.
// The mocked handler answers every request, so nothing reaches these addresses.
const VIDEO_EMBED = '<oembed url="https://1.1.1.1/watch"></oembed>';
const PAGE_EMBED = '<oembed url="https://8.8.8.8/about"></oembed>';
const DOWN_EMBED = '<oembed url="https://9.9.9.9/clip"></oembed>';

beforeEach(function () {
    $handler = fn (RequestInterface $request) => match ($request->getUri()->getHost()) {
        '1.1.1.1' => Create::promiseFor(new Response(200, ['Content-Type' => 'text/html'], '<meta property="og:video" content="https://1.1.1.1/clip.mp4">')),
        '9.9.9.9' => Create::rejectionFor(new ConnectException('Could not resolve host', $request)),
        default => Create::promiseFor(new Response(200, ['Content-Type' => 'text/html'], '<title>About</title>')),
    };

    app()->bind(GuzzleClient::class, fn () => new GuzzleClient(['handler' => $handler]));

    $this->field = createCkeditorField(['parseEmbeds' => true]);
});

it('keeps tags that have no embed code', function () {
    $html = (string) new FieldData(VIDEO_EMBED.PAGE_EMBED, null, $this->field);

    expect($html)
        ->toContain('<video src="https://1.1.1.1/clip.mp4"')
        ->toContain(PAGE_EMBED);
});

it('converts other tags when one URL fails', function () {
    $html = (string) new FieldData(DOWN_EMBED.VIDEO_EMBED, null, $this->field);

    expect($html)
        ->toContain(DOWN_EMBED)
        ->toContain('<video src="https://1.1.1.1/clip.mp4"');
});
