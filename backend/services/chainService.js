const { ethers } = require('ethers')

function getProvider() {
  const url = process.env.CHAIN_RPC_URL
  if (!url) return null
  try { return new ethers.JsonRpcProvider(url) } catch { return null }
}

function getWallet(provider) {
  const pk = process.env.CHAIN_PRIVATE_KEY
  if (!pk || !provider) return null
  try { return new ethers.Wallet(pk, provider) } catch { return null }
}

async function anchorHash(hashValue) {
  const provider = getProvider()
  const wallet = getWallet(provider)
  if (!provider || !wallet) return { txHash: null, chain: null }
  const chainId = await provider.getNetwork().then(n => Number(n.chainId)).catch(() => null)
  const chain = chainId ? String(chainId) : null
  const tx = await wallet.sendTransaction({ to: wallet.address, value: 0, data: ethers.hexlify(ethers.toUtf8Bytes(hashValue)) })
  const receipt = await tx.wait()
  return { txHash: receipt?.hash || tx?.hash || null, chain }
}

module.exports = { anchorHash }
