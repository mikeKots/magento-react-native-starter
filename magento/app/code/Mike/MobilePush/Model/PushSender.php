<?php
declare(strict_types=1);

namespace Mike\MobilePush\Model;

use Magento\Framework\HTTP\Client\CurlFactory;
use Psr\Log\LoggerInterface;

class PushSender
{
    private const URL = 'https://exp.host/--/api/v2/push/send';

    public function __construct(
        private readonly CurlFactory $curlFactory,
        private readonly LoggerInterface $logger
    ) {
    }

    /**
     * @throws \RuntimeException on transport error, non-200 or invalid JSON
     */
    public function send(array $messages): array
    {
        $curl = $this->curlFactory->create();
        $curl->setTimeout(15);
        $curl->addHeader('Content-Type', 'application/json');
        $curl->addHeader('Accept', 'application/json');
        $curl->post(self::URL, json_encode($messages, JSON_THROW_ON_ERROR));

        $status = $curl->getStatus();
        $body = $curl->getBody();
        $this->logger->info('Expo push', ['request' => $messages, 'status' => $status, 'response' => $body]);
        $decoded = json_decode($body, true);
        if ($status !== 200 || !is_array($decoded)) {
            throw new \RuntimeException('Expo push failed, HTTP ' . $status);
        }
        return $decoded;
    }
}
