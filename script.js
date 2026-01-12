const CONTRACT_ADDRESS = "0x562d1f41dC3A3237F38A0897a258fF1344db8cDF";

const ABI = [
  "function claimReward()",
  "function redeem(uint256)",
  "function balanceOf(address)view returns(uint256)",
  "event RewardClaimed(address indexed user,uint256 amount,uint256 time)",
  "event RewardRedeemed(address indexed user,uint256 amount)"
];

let provider, signer, contract, user;

function showPage(id,el){
  document.querySelectorAll(".section").forEach(s=>s.classList.add("hidden"));
  document.getElementById(id).classList.remove("hidden");
  document.querySelectorAll(".nav-link").forEach(n=>n.classList.remove("active"));
  el.classList.add("active");
}

function short(addr){return addr.slice(0,6)+"..."+addr.slice(-4)}

async function connectWallet(){
  provider = new ethers.providers.Web3Provider(window.ethereum);
  await provider.send("eth_requestAccounts", []);
  signer = provider.getSigner();
  user = await signer.getAddress();
  contract = new ethers.Contract(CONTRACT_ADDRESS, ABI, signer);

  document.getElementById("walletAddress").innerText = short(user);
  document.getElementById("connectBtn").classList.add("hidden");
  document.getElementById("claimBtn").classList.remove("hidden");

  loadBalance();
  loadHistory();
}

async function loadBalance(){
  const bal = await contract.balanceOf(user);
  document.getElementById("walletBalance").innerText =
    ethers.utils.formatUnits(bal,18);
}

async function claimReward(){
  await contract.claimReward();
  document.getElementById("status").innerText="Reward claimed!";
  loadBalance();
  setTimeout(loadHistory,3000);
}

async function redeem(cost){
  await contract.redeem(ethers.utils.parseUnits(cost.toString(),18));
  alert("Redeem sent on-chain");
  loadBalance();
  setTimeout(loadHistory,3000);
}

async function loadHistory(){
  const box = document.getElementById("historyList");
  box.innerHTML = "Loading...";

  const read = new ethers.Contract(CONTRACT_ADDRESS, ABI, provider);

  const claim = await read.queryFilter(read.filters.RewardClaimed(user), -5000);
  const redeem = await read.queryFilter(read.filters.RewardRedeemed(user), -5000);

  const all = [];

  claim.forEach(e=>{
    all.push({
      type:"CLAIM",
      amount:ethers.utils.formatUnits(e.args.amount,18),
      time:new Date(e.args.time.toNumber()*1000),
      tx:e.transactionHash
    });
  });

  redeem.forEach(e=>{
    all.push({
      type:"REDEEM",
      amount:ethers.utils.formatUnits(e.args.amount,18),
      time:null,
      tx:e.transactionHash
    });
  });

  if(!all.length){box.innerHTML="No history";return}

  box.innerHTML="";
  all.reverse().forEach(h=>{
    box.innerHTML+=`
      <div class="history-item">
        <b class="${h.type==="CLAIM"?"history-claim":"history-redeem"}">${h.type}</b>
        — ${h.amount} ABS<br>
        <span>${h.time?h.time.toLocaleString():"Redeem submitted"}</span><br>
        <a class="tx" target="_blank" href="https://sepolia.etherscan.io/tx/${h.tx}">
          View Transaction →
        </a>
      </div>`;
  });
}

document.getElementById("connectBtn").onclick=connectWallet;
document.getElementById("claimBtn").onclick=claimReward;