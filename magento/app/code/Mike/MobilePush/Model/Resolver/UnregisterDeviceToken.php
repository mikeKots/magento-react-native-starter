<?php
declare(strict_types=1);

namespace Mike\MobilePush\Model\Resolver;

use Magento\Framework\App\ResourceConnection;
use Magento\Framework\GraphQl\Config\Element\Field;
use Magento\Framework\GraphQl\Exception\GraphQlAuthorizationException;
use Magento\Framework\GraphQl\Query\ResolverInterface;
use Magento\Framework\GraphQl\Schema\Type\ResolveInfo;

class UnregisterDeviceToken implements ResolverInterface
{
    public function __construct(private readonly ResourceConnection $resource)
    {
    }

    public function resolve(Field $field, $context, ResolveInfo $info, ?array $value = null, ?array $args = null): bool
    {
        if (!$context->getExtensionAttributes()->getIsCustomer()) {
            throw new GraphQlAuthorizationException(__('The current customer isn\'t authorized.'));
        }
        $this->resource->getConnection()->delete(
            $this->resource->getTableName('mobile_device_token'),
            ['token = ?' => (string)($args['token'] ?? ''), 'customer_id = ?' => (int)$context->getUserId()]
        );
        return true;
    }
}
