<?php
declare(strict_types=1);

namespace Mike\MobilePush\Model\Resolver;

use Magento\Framework\App\ResourceConnection;
use Magento\Framework\Exception\LocalizedException;
use Magento\Framework\GraphQl\Config\Element\Field;
use Magento\Framework\GraphQl\Exception\GraphQlAuthorizationException;
use Magento\Framework\GraphQl\Exception\GraphQlInputException;
use Magento\Framework\GraphQl\Query\ResolverInterface;
use Magento\Framework\GraphQl\Schema\Type\ResolveInfo;

class RegisterDeviceToken implements ResolverInterface
{
    public function __construct(private readonly ResourceConnection $resource)
    {
    }

    public function resolve(Field $field, $context, ResolveInfo $info, ?array $value = null, ?array $args = null): bool
    {
        if (!$context->getExtensionAttributes()->getIsCustomer()) {
            throw new GraphQlAuthorizationException(__('The current customer isn\'t authorized.'));
        }
        $token = trim((string)($args['token'] ?? ''));
        $platform = (string)($args['platform'] ?? '');
        if (!in_array($platform, ['ios', 'android'], true)) {
            throw new GraphQlInputException(__('Platform must be "ios" or "android".'));
        }
        if (strlen($token) > 255 || !preg_match('/^Expo(nent)?PushToken\[.+\]$/', $token)) {
            throw new GraphQlInputException(__('Invalid Expo push token.'));
        }
        try {
            $this->resource->getConnection()->insertOnDuplicate(
                $this->resource->getTableName('mobile_device_token'),
                ['customer_id' => (int)$context->getUserId(), 'token' => $token, 'platform' => $platform, 'updated_at' => date('Y-m-d H:i:s')],
                ['customer_id', 'platform', 'updated_at']
            );
        } catch (\Throwable $e) {
            throw new LocalizedException(__('Could not register device token.'), $e);
        }
        return true;
    }
}
