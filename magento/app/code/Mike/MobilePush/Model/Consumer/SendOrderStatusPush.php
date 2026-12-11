<?php
declare(strict_types=1);

namespace Mike\MobilePush\Model\Consumer;

use Magento\Framework\App\ResourceConnection;
use Mike\MobilePush\Model\PushSender;
use Psr\Log\LoggerInterface;

class SendOrderStatusPush
{
    public function __construct(
        private readonly ResourceConnection $resource,
        private readonly PushSender $sender,
        private readonly LoggerInterface $logger
    ) {
    }

    public function process(string $message): void
    {
        $data = json_decode($message, true);
        if (!is_array($data) || !isset($data['customer_id'], $data['order_id'])) {
            $this->logger->error('MobilePush: malformed message', ['message' => $message]);
            return;
        }
        $db = $this->resource->getConnection();
        $table = $this->resource->getTableName('mobile_device_token');
        $tokens = $db->fetchCol($db->select()->from($table, 'token')->where('customer_id = ?', (int)$data['customer_id']));
        if (!$tokens) {
            return;
        }
        $messages = array_map(static fn (string $to): array => [
            'to' => $to,
            'title' => 'Order #' . $data['increment_id'],
            'body' => 'Status: ' . $data['status'],
            'data' => ['orderId' => $data['order_id']],
        ], $tokens);

        // A thrown exception here makes the queue mark the message as errored (retry/failed) - intended.
        $response = $this->sender->send($messages);
        foreach ($response['data'] ?? [] as $i => $ticket) {
            if (($ticket['status'] ?? '') === 'error' && ($ticket['details']['error'] ?? '') === 'DeviceNotRegistered') {
                $db->delete($table, ['token = ?' => $tokens[$i]]);
                $this->logger->info('MobilePush: removed stale token', ['token' => $tokens[$i]]);
            }
        }
    }
}
