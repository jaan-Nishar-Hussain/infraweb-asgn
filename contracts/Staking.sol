// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

// Simple staking: 1%/day on principal, 0.5% referral on deposit, claim once per 24h.
contract Staking is Ownable, ReentrancyGuard {
    using SafeERC20 for IERC20;

    struct UserInfo {
        uint256 principal;    
        uint256 lastClaim;     
        address referrer;       
    }

    IERC20 public immutable token;             
    uint256 public constant BP = 10_000;         
    uint256 public constant DAY = 1 days;      
    uint256 public constant ROI_BP = 100;     
    uint256 public constant REFERRAL_BP = 50;    

    mapping(address => UserInfo) public users;

    event Staked(address indexed user, uint256 amountIn, uint256 netStaked, address indexed referrer, uint256 referralPaid);
    event Claimed(address indexed user, uint256 reward, uint256 periodsPaid, uint256 newLastClaim);
    event Unstaked(address indexed user, uint256 amount);
    event Rescue(address indexed token, uint256 amount);

    constructor(IERC20 _token, address _owner) Ownable(_owner) {
        require(address(_token) != address(0), "token=0");
        token = _token;
    }

    // Stake tokens; optional referrer gets 0.5% of the deposit.
    function stake(uint256 amount, address referrer) external nonReentrant {
        require(amount > 0, "amount=0");

    token.safeTransferFrom(msg.sender, address(this), amount);


        uint256 referralPaid;
        address ref = (referrer != msg.sender) ? referrer : address(0);
        if (ref != address(0)) {
            referralPaid = (amount * REFERRAL_BP) / BP;
            if (referralPaid > 0) {
                token.safeTransfer(ref, referralPaid);
            }
        }

        uint256 net = amount - referralPaid;
        require(net > 0, "net=0");

        UserInfo storage u = users[msg.sender];
        u.principal += net;
        if (u.lastClaim == 0) {
            u.lastClaim = block.timestamp;
        }
        if (u.referrer == address(0) && ref != address(0)) {
            u.referrer = ref;
        }

        emit Staked(msg.sender, amount, net, ref, referralPaid);
    }

    // Claim rewards for full days since last claim.
    function claim() external nonReentrant {
        UserInfo storage u = users[msg.sender];
        require(u.principal > 0, "no principal");
        require(u.lastClaim > 0, "never staked");

        uint256 elapsed = block.timestamp - u.lastClaim;
        require(elapsed >= DAY, "too soon");

    uint256 periods = elapsed / DAY; // full days
    uint256 rewardPerDay = (u.principal * ROI_BP) / BP; // 1% per day
        uint256 reward = rewardPerDay * periods;
        require(reward > 0, "no reward");

        u.lastClaim += periods * DAY;
        token.safeTransfer(msg.sender, reward);

        emit Claimed(msg.sender, reward, periods, u.lastClaim);
    }

    // Unstake principal; rewards are claimed separately.
    function unstake(uint256 amount) external nonReentrant {
        UserInfo storage u = users[msg.sender];
        require(amount > 0, "amount=0");
        require(u.principal >= amount, "insufficient principal");

        u.principal -= amount;
        token.safeTransfer(msg.sender, amount);

        emit Unstaked(msg.sender, amount);
    }

    // View pending rewards if claiming now.
    function pendingRewards(address user) external view returns (uint256 reward, uint256 periods) {
        UserInfo storage u = users[user];
        if (u.principal == 0 || u.lastClaim == 0) return (0, 0);
        uint256 elapsed = block.timestamp - u.lastClaim;
        periods = elapsed / DAY;
        if (periods == 0) return (0, 0);
        uint256 rewardPerDay = (u.principal * ROI_BP) / BP; 
        reward = rewardPerDay * periods;
    }

    // Owner utility to recover tokens.
    function rescue(address erc20, uint256 amount) external onlyOwner {
        IERC20(erc20).safeTransfer(owner(), amount);
        emit Rescue(erc20, amount);
    }
}
