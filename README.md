# KrishiChain

Follows farm produce from the farmer to the shopper. Each batch gets a QR code, and a fingerprint of its details is stored on the Ethereum Sepolia test network, so later changes to the record can be spotted.

## How it works

1. A farmer registers a batch of produce and gets a QR code for it.
2. Traders and retailers scan the code and add each sale and price.
3. A shopper scans the code to see the full journey and price history.
4. The server hashes the batch data again and compares it with the hash in the `ProduceTracker` contract. If the blockchain cannot be reached, it compares with the hash stored in the database instead.

**Built with:** React, Vite, Tailwind CSS, Node.js, Express, MongoDB, Solidity, Hardhat, ethers.js

| Folder | Contents |
| --- | --- |
| `client/` | Web app for farmers, traders, retailers and shoppers |
| `server/` | REST API |
| `blockchain/` | Smart contract and deploy script |
| `docs/` | Deployment guide and development notes |

## Run it

With Docker, from the project root:

```bash
docker compose up
```

Then open http://localhost:5173. The passwords in `docker-compose.yml` are for local use only.

Without Docker, you need Node.js 20 or later and MongoDB. Copy `.env.example` to `.env` in `server/` and `client/`, fill in the values, then run each part in its own terminal:

```bash
cd server && npm install && npm run dev
cd client && npm install && npm run dev
```

### Smart contract

To try the contract on your own machine:

```bash
cd blockchain
npm install
npm run node                                               # terminal 1
npx hardhat run scripts/deploy.js --network localhost      # terminal 2
```

To deploy to Sepolia, set `PRIVATE_KEY` and `RPC_URL` in `blockchain/.env` and run `npm run deploy:sepolia`. Use a wallet that holds only test funds.

The current Sepolia contract is [`0x206F…3087`](https://sepolia.etherscan.io/address/0x206F4a02A578F36Bd599076431cF947B6B943087).

## Test

```bash
cd server && npm test
```

The tests cover the health check, the API root and rate limiting. The contract has no tests yet.

## Deploy

See the [deployment guide](docs/deployment.md).

## License

[MIT](LICENSE)
