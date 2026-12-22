<?php

namespace craftcms\ckeditortests\unit;

use CkeditorTestHelpers;
use Codeception\Test\Unit;
use Craft;
use craft\ckeditor\data\FieldData;
use GuzzleHttp\Client;
use GuzzleHttp\Exception\ConnectException;
use GuzzleHttp\Promise\Create;
use GuzzleHttp\Psr7\Response;
use Psr\Http\Message\RequestInterface;

class ParseEmbedsTest extends Unit
{
    use CkeditorTestHelpers;

    private const VIDEO = '<oembed url="https://video.test/watch"></oembed>';
    private const PAGE = '<oembed url="https://page.test/about"></oembed>';
    private const DOWN = '<oembed url="https://down.test/clip"></oembed>';

    protected function _before(): void
    {
        $handler = function(RequestInterface $request) {
            return match ($request->getUri()->getHost()) {
                'video.test' => Create::promiseFor(new Response(200, ['Content-Type' => 'text/html'], '<meta property="og:video" content="https://video.test/clip.mp4">')),
                'down.test' => Create::rejectionFor(new ConnectException('Could not resolve host', $request)),
                default => Create::promiseFor(new Response(200, ['Content-Type' => 'text/html'], '<title>About</title>')),
            };
        };

        Craft::$container->set(Client::class, fn() => new Client(['handler' => $handler]));
    }

    protected function _after(): void
    {
        Craft::$container->clear(Client::class);
    }

    public function testKeepsTagsThatHaveNoEmbedCode(): void
    {
        $html = $this->render(self::VIDEO . self::PAGE);

        self::assertStringContainsString('<video src="https://video.test/clip.mp4"', $html);
        self::assertStringContainsString(self::PAGE, $html);
    }

    public function testConvertsOtherTagsWhenOneUrlFails(): void
    {
        $html = $this->render(self::DOWN . self::VIDEO);

        self::assertStringContainsString(self::DOWN, $html);
        self::assertStringContainsString('<video src="https://video.test/clip.mp4"', $html);
    }

    private function render(string $content): string
    {
        $field = $this->createCkeditorField(['parseEmbeds' => true]);

        return (string)(new FieldData($content, null, $field));
    }
}
