<?php

namespace craftcms\ckeditortests\unit;

use craft\ckeditor\data\FieldData;
use craft\elements\Entry;
use PHPUnit\Framework\TestCase;
use ReflectionClass;
use ReflectionProperty;
use yii\base\Component;

/**
 * Covers serializing FieldData (e.g. when it’s stored in the cache) after an owner has been set on it.
 */
class FieldDataSerializationTest extends TestCase
{
    public function testOwnerIsNotSerialized(): void
    {
        $fieldData = (new ReflectionClass(FieldData::class))->newInstanceWithoutConstructor();
        (new ReflectionProperty(FieldData::class, 'rawContent'))->setValue($fieldData, '<p>Hello</p>');
        $fieldData->setSiteId(1);

        // An owner that can’t be serialized, like an element with a closure event handler attached
        $owner = (new ReflectionClass(Entry::class))->newInstanceWithoutConstructor();
        (new ReflectionProperty(Component::class, '_events'))->setValue($owner, ['x' => [[fn() => 1, null]]]);
        $fieldData->setOwner($owner);

        $copy = unserialize(serialize($fieldData));

        $this->assertInstanceOf(FieldData::class, $copy);
        $this->assertSame('<p>Hello</p>', (new ReflectionProperty(FieldData::class, 'rawContent'))->getValue($copy));
        $this->assertSame(1, $copy->getSiteId());
        $this->assertNull((new ReflectionProperty(FieldData::class, 'owner'))->getValue($copy));
    }
}
