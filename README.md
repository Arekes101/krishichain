# KrishiChain

Follows farm produce from the farmer to the shopper. Each batch gets a QR code, and a fingerprint of its details is stored on the Ethereum Sepolia test network, so later changes to the record can be spotted.

![What a shopper sees after scanning the code](docs/screenshot.png)

## How it works

1. A farmer registers a batch of produce and gets a QR code for it. The server stores a hash of the details in the `ProduceTracker` contract.
2. Traders and retailers scan the code and ask to buy the batch. It changes hands when the seller accepts. A batch is always sold whole.
3. The retailer sets the shop price.
4. A shopper scans the code and sees the journey, every price, and whether the details still match the hash:

   | Result | Meaning |
   | --- | --- |
   | Verified | They match the hash on the blockchain |
   | Not on blockchain | They match the hash in the database, but the blockchain could not confirm it |
   | Changed | They differ from what the farmer registered |

Users sign in with their wallet: it signs a one-time message, which costs nothing. The server's own wallet pays for the blockchain transactions, so users need no test funds.

**Built with:** React, Vite, Node.js, Express, MongoDB, Solidity, Hardhat, ethers.js

| Folder | Contents |
| --- | --- |
| `client/` | Web app for farmers, traders, retailers and shoppers |
| `server/` | REST API |
| `blockchain/` | Smart contract and deploy script |
| `docs/` | Deployment guide and development notes |

## Run it

With Docker:

```bash
docker compose up --build
docker compose exec server npm run seed   # optional sample data
```

Open http://localhost:5173. This setup has `DEMO_LOGIN` on, so you can sign in with the phone number of any sample user, without a wallet: farmer `9876543210`, trader `9876543211`, retailer `9876543213`. It does not use a blockchain.

Without Docker, you need Node.js 22 or later and MongoDB. Copy `.env.example` to `.env` in `server/` and `client/`, then run each part in its own terminal:

```bash
cd server && npm install && npm run dev
cd client && npm install && npm run dev
```

### With a local blockchain

```bash
cd blockchain
npm install
npm run node            # terminal 1, prints test wallets
npm run deploy:local    # terminal 2, prints the contract address
```

Then set these in `server/.env` and restart the server: `RPC_URL=http://127.0.0.1:8545`, `CONTRACT_ADDRESS`, and the `PRIVATE_KEY` of the first test wallet.

To deploy to Sepolia, set `PRIVATE_KEY` and `RPC_URL` in `blockchain/.env` and run `npm run deploy:sepolia`. Use a wallet that holds only test funds.

The contract at [`0x206F…3087`](https://sepolia.etherscan.io/address/0x206F4a02A578F36Bd599076431cF947B6B943087) is an earlier version. It can record only the first sale of a batch, because after that the server is no longer its owner. The version in this repository fixes that and has to be deployed again to be used.

## Test

```bash
cd server && npm test        # needs MongoDB, uses the database krishichain_test
cd blockchain && npm test
cd client && npm test
```

The server tests cover sign-in, who may do what, sales, two buyers at the same moment, and verification. The contract tests cover hashes, sales and access.

## Limits

- The blockchain shows that a record has not changed since it was registered. It cannot show that what the farmer entered was true.
- Only the batch details are covered by the hash. Sales are recorded on the blockchain, but the page a shopper sees reads them from the database.
- Everyone's name, role, location and wallet address are public. Phone numbers are not.
- The trust score is always 100. Nothing changes it yet.

## Deploy

See the [deployment guide](docs/deployment.md).

## License

[MIT](LICENSE)
