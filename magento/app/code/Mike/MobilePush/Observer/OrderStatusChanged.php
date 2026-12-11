<?php
declare(strict_types=1);

namespace Mike\MobilePush\Observer;

use Magento\Framework\Event\Observer;
use Magento\Framework\Event\ObserverInterface;
use Magento\Framework\MessageQueue\PublisherInterface;
use Psr\Log\LoggerInterface;

class OrderStatusChanged implements ObserverInterface
{
    public function __construct(
        private readonly PublisherInterface $publisher,
        private readonly LoggerInterface $logger
    ) {
    }

    public function execute(Observer $observer): void
    {
        $order = $observer->getEvent()->getOrder();
        if (!$order->getCustomerId() || !$order->dataHasChangedFor('status')) {
            return;
        }
        try {
            $this->publisher->publish('mike.push.order_status', json_encode([
                'order_id' => (int)$order->getId(),
                'customer_id' => (int)$order->getCustomerId(),
                'status' => $order->getStatus(),
                'increment_id' => $order->getIncrementId(),
            ], JSON_THROW_ON_ERROR));
        } catch (\Throwable $e) {
            $this->logger->error('MobilePush publish failed: ' . $e->getMessage());
        }
    }
}
