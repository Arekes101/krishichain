const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("ProduceTracker", () => {
  let tracker, server, farmer, trader, retailer;
  const sell = (from, to) => tracker.connect(from).transferOwnership("B1", to, 100, 5, "Salem", "TXN1");

  beforeEach(async () => {
    [server, farmer, trader, retailer] = await ethers.getSigners();
    tracker = await ethers.deployContract("ProduceTracker");
    await tracker.createBatch("B1", "Tomato", "Salem", 1700000000, "abc");
  });

  it("confirms only the original fingerprint", async () => {
    expect(await tracker.verifyBatch("B1", "abc")).to.equal(true);
    expect(await tracker.verifyBatch("B1", "abd")).to.equal(false);
    await expect(tracker.verifyBatch("B2", "abc")).to.be.revertedWith("Batch does not exist");
  });

  it("does not let anyone replace a batch", async () => {
    await expect(tracker.connect(farmer).createBatch("B1", "Rice", "Salem", 1, "xyz")).to.be.revertedWith("Batch already exists");
  });

  it("lets the server record every sale, not only the first", async () => {
    await sell(server, trader);
    await sell(server, retailer);
    expect(await tracker.getCurrentOwner("B1")).to.equal(retailer.address);
    const history = await tracker.getBatchHistory("B1");
    expect(history.map((sale) => sale.from)).to.deep.equal([server.address, trader.address]);
  });

  it("lets the owner sell, and nobody else", async () => {
    await sell(server, trader);
    await expect(sell(farmer, farmer)).to.be.revertedWith("Only the current owner or the operator can do this");
    await sell(trader, retailer);
    await expect(sell(trader, farmer)).to.be.revertedWith("Only the current owner or the operator can do this");
  });

  it("rejects a sale to the current owner or to no one", async () => {
    await sell(server, trader);
    await expect(sell(server, trader)).to.be.revertedWith("Cannot transfer to the current owner");
    await expect(sell(server, ethers.ZeroAddress)).to.be.revertedWith("Invalid new owner address");
  });
});
