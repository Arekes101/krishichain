# Deployment guide

This setup uses MongoDB Atlas for the database, Render for the API and Vercel for the web app. The contract runs on the Ethereum Sepolia test network.

## 1. Database

1. Create a cluster in [MongoDB Atlas](https://www.mongodb.com/atlas/database).
2. Add a database user and save the password.
3. Under **Network Access**, allow Render to connect. `0.0.0.0/0` works but opens the database to any address, so use a strong password.
4. Copy the Node.js connection string.

## 2. Smart contract

You can use the existing contract, `0x206F4a02A578F36Bd599076431cF947B6B943087`, or deploy your own:

1. Create a new wallet for testing only and get Sepolia ETH from a faucet.
2. Set `PRIVATE_KEY` and `RPC_URL` in `blockchain/.env`.
3. Run:

   ```bash
   cd blockchain
   npm install
   npm run deploy:sepolia
   ```

## 3. API on Render

1. Choose **New > Blueprint** and select this repository. Render reads `render.yaml`.
2. Set these variables:

   | Variable | Value |
   | --- | --- |
   | `MONGO_URI` | Connection string from step 1 |
   | `PRIVATE_KEY` | Key of the test wallet |
   | `CLIENT_URL` | Your Vercel URL, added after step 4 |
   | `CONTRACT_ADDRESS` | Your contract, if you deployed one |
   | `PINATA_API_KEY`, `PINATA_SECRET` | Optional, for image uploads |

Never commit the private key.

## 4. Web app on Vercel

1. Import this repository and set the root directory to `client`.
2. Set `VITE_API_URL` to your Render URL followed by `/api`.
3. Set `VITE_CONTRACT_ADDRESS` to the contract address.
4. Deploy, then put the Vercel URL in `CLIENT_URL` on Render and redeploy the API.

## If something fails

| Problem | Check |
| --- | --- |
| API cannot reach MongoDB | Network access list and password in `MONGO_URI` |
| Blockchain transactions fail | The wallet has Sepolia ETH, and `CONTRACT_ADDRESS` and `RPC_URL` are both for Sepolia |
| CORS errors in the browser | `CLIENT_URL` matches the Vercel URL exactly |
