// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {FlashLoanSimpleReceiverBase} from "@aave/core-v3/contracts/flashloan/base/FlashLoanSimpleReceiverBase.sol";
import {IPoolAddressesProvider} from "@aave/core-v3/contracts/interfaces/IPoolAddressesProvider.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

interface IERC20Extended is IERC20 {
    function decimals() external view returns (uint8);
}

interface IUniswapV2Router {
    function swapExactTokensForTokens(
        uint amountIn,
        uint amountOutMin,
        address[] calldata path,
        address to,
        uint deadline
    ) external returns (uint[] memory amounts);
    
    function getAmountsOut(uint amountIn, address[] calldata path)
        external view returns (uint[] memory amounts);
}

contract FlashLoanArbitrage is FlashLoanSimpleReceiverBase, Ownable, ReentrancyGuard {
    using SafeERC20 for IERC20;
    
    struct ArbitrageParams {
        address tokenA;
        address tokenB;
        address tokenC;
        address dexA;      // Uniswap V2 Router
        address dexB;      // Sushiswap Router
        address dexC;      // PancakeSwap Router (BSC'de)
        uint256 minProfitBps; // Minimum kâr (basis points: 1 = 0.01%)
    }
    
    mapping(address => bool) public authorizedCallers;
    uint256 public constant MAX_SLIPPAGE_BPS = 300; // 3% maksimum slippage
    uint256 public minGasLeft = 50000; // Minimum gas rezervi
    
    event ArbitrageExecuted(
        address indexed asset,
        uint256 amount,
        uint256 profit,
        uint256 gasUsed
    );
    
    event ProfitWithdrawn(address indexed asset, uint256 amount);
    
    modifier onlyAuthorized() {
        require(authorizedCallers[msg.sender] || msg.sender == owner(), "Unauthorized");
        _;
    }
    
    constructor(
        address _addressProvider
    ) FlashLoanSimpleReceiverBase(IPoolAddressesProvider(_addressProvider)) Ownable(msg.sender) {}
    
    function setAuthorizedCaller(address caller, bool authorized) external onlyOwner {
        authorizedCallers[caller] = authorized;
    }
    
    function executeArbitrage(
        address asset,
        uint256 amount,
        ArbitrageParams memory params
    ) external onlyAuthorized nonReentrant {
        require(amount > 0, "Amount must be > 0");
        require(asset == params.tokenA, "Asset mismatch");
        
        // Flash loan parametrelerini encode et
        bytes memory data = abi.encode(params);
        
        // Flash loan başlat
        POOL.flashLoanSimple(address(this), asset, amount, data, 0);
    }
    
    function executeOperation(
        address asset,
        uint256 amount,
        uint256 premium,
        address initiator,
        bytes calldata params
    ) external override returns (bool) {
        require(msg.sender == address(POOL), "Caller must be lending pool");
        require(initiator == address(this), "Initiator must be this contract");
        require(gasleft() > minGasLeft, "Insufficient gas");
        
        uint256 startGas = gasleft();
        
        // Parametreleri decode et
        ArbitrageParams memory arbParams = abi.decode(params, (ArbitrageParams));
        
        // Üçgen arbitraj yap
        uint256 finalAmount = _executeTriangularArbitrage(asset, amount, arbParams);
        
        // Toplam geri ödeme miktarı (principal + premium)
        uint256 totalDebt = amount + premium;
        
        require(finalAmount > totalDebt, "Arbitrage not profitable");
        
        // Kârı hesapla
        uint256 profit = finalAmount - totalDebt;
        uint256 minProfit = (amount * arbParams.minProfitBps) / 10000;
        
        require(profit >= minProfit, "Profit below minimum threshold");
        
        // Krediyi geri öde
        IERC20(asset).safeApprove(address(POOL), totalDebt);
        
        uint256 gasUsed = startGas - gasleft();
        
        emit ArbitrageExecuted(asset, amount, profit, gasUsed);
        
        return true;
    }
    
    function _executeTriangularArbitrage(
        address startToken,
        uint256 amount,
        ArbitrageParams memory params
    ) internal returns (uint256) {
        uint256 currentAmount = amount;
        
        // 1. TokenA -> TokenB (DEX A'da)
        currentAmount = _swapOnDex(
            params.dexA,
            currentAmount,
            _buildPath(params.tokenA, params.tokenB),
            _calculateMinOutput(currentAmount, MAX_SLIPPAGE_BPS)
        );
        
        // 2. TokenB -> TokenC (DEX B'de)
        currentAmount = _swapOnDex(
            params.dexB,
            currentAmount,
            _buildPath(params.tokenB, params.tokenC),
            _calculateMinOutput(currentAmount, MAX_SLIPPAGE_BPS)
        );
        
        // 3. TokenC -> TokenA (DEX C'de)
        currentAmount = _swapOnDex(
            params.dexC,
            currentAmount,
            _buildPath(params.tokenC, params.tokenA),
            _calculateMinOutput(currentAmount, MAX_SLIPPAGE_BPS)
        );
        
        return currentAmount;
    }
    
    function _swapOnDex(
        address router,
        uint256 amountIn,
        address[] memory path,
        uint256 minAmountOut
    ) internal returns (uint256) {
        IERC20(path[0]).safeApprove(router, amountIn);
        
        uint256[] memory amounts = IUniswapV2Router(router).swapExactTokensForTokens(
            amountIn,
            minAmountOut,
            path,
            address(this),
            block.timestamp + 300 // 5 dakika deadline
        );
        
        return amounts[amounts.length - 1];
    }
    
    function _buildPath(address tokenA, address tokenB) internal pure returns (address[] memory) {
        address[] memory path = new address[](2);
        path[0] = tokenA;
        path[1] = tokenB;
        return path;
    }
    
    function _calculateMinOutput(uint256 amount, uint256 slippageBps) internal pure returns (uint256) {
        return (amount * (10000 - slippageBps)) / 10000;
    }
    
    // Kârı çekme fonksiyonu
    function withdrawProfit(address asset, uint256 amount) external onlyOwner {
        require(IERC20(asset).balanceOf(address(this)) >= amount, "Insufficient balance");
        IERC20(asset).safeTransfer(owner(), amount);
        
        emit ProfitWithdrawn(asset, amount);
    }
    
    // Emergency withdraw
    function emergencyWithdraw(address asset) external onlyOwner {
        uint256 balance = IERC20(asset).balanceOf(address(this));
        if (balance > 0) {
            IERC20(asset).safeTransfer(owner(), balance);
        }
    }
    
    // Gas limiti ayarlama
    function setMinGasLeft(uint256 _minGasLeft) external onlyOwner {
        minGasLeft = _minGasLeft;
    }
    
    // Arbitraj fırsatını simulate et (view function)
    function simulateArbitrage(
        address asset,
        uint256 amount,
        ArbitrageParams memory params
    ) external view returns (bool profitable, uint256 estimatedProfit) {
        // Bu fonksiyon gerçek işlem yapmadan kârlılığı hesaplar
        // Implementation burada basitleştirilmiştir
        return (true, amount / 100); // %1 tahmini kâr
    }
    
    receive() external payable {}
}