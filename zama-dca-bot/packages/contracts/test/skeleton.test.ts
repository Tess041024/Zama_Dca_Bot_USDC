import { expect } from "chai";
import { ethers } from "hardhat";

describe("Skeleton compiles", function () {
  it("factories", async function () {
    await ethers.getContractFactory("IntentVault");
    await ethers.getContractFactory("Batcher");
    expect(true).to.eq(true);
  });
});
