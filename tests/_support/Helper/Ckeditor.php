<?php

namespace Helper;

use Closure;
use Codeception\Module;
use Codeception\TestInterface;
use craft\ckeditor\Field;
use craft\ckeditor\Plugin;
use ReflectionFunction;
use ReflectionProperty;
use yii\base\Application;
use yii\base\Event;

/**
 * Clears CKEditor’s static caches before each test, and keeps the plugin’s class-level event handlers from piling up.
 */
class Ckeditor extends Module
{
    private ?Closure $dropReplacedPluginHandlers = null;

    public function _before(TestInterface $test): void
    {
        // Nested entry managers are cached by field ID, and IDs get reused once a suite reinstalls the database
        (new ReflectionProperty(Field::class, 'entryManagers'))->setValue(null, []);

        // Craft’s test connector creates the plugin again before each request, which registers its class-level
        // handlers again, so every save would maintain nested entries once per plugin instance.
        // Production requests only create it once, so drop the handlers of the instances that were replaced.
        $this->dropReplacedPluginHandlers = fn() => $this->dropReplacedPluginHandlers();
        Event::on(Application::class, Application::EVENT_BEFORE_REQUEST, $this->dropReplacedPluginHandlers);
    }

    public function _after(TestInterface $test): void
    {
        // Without a handler, Event::off() would remove every class-level handler for the event
        if ($this->dropReplacedPluginHandlers) {
            Event::off(Application::class, Application::EVENT_BEFORE_REQUEST, $this->dropReplacedPluginHandlers);
            $this->dropReplacedPluginHandlers = null;
        }
    }

    private function dropReplacedPluginHandlers(): void
    {
        $events = new ReflectionProperty(Event::class, '_events');
        $currentPlugin = Plugin::getInstance();
        $handlers = $events->getValue();

        foreach ($handlers as $name => $classes) {
            foreach ($classes as $class => $classHandlers) {
                $handlers[$name][$class] = array_values(array_filter($classHandlers, function(array $handler) use ($currentPlugin) {
                    if (!$handler[0] instanceof Closure) {
                        return true;
                    }
                    $owner = (new ReflectionFunction($handler[0]))->getClosureThis();
                    return !$owner instanceof Plugin || $owner === $currentPlugin;
                }));
            }
        }

        $events->setValue(null, $handlers);
    }
}
