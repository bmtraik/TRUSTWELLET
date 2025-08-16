let navigationHistory = ['screen-home'];
let previousScreenForCoinDetail = 'screen-home';

const assetPrices = {
    usdt_bnb: 1.00, usdt_tron: 1.08, usdt_eth: 1.00,
    bnb_main: 300.00, eth_main: 2000.00, trx_main: 0.10    
};
let assetBalances = { 
    usdt_bnb: 0, usdt_tron: 0, usdt_eth: 0,
    bnb_main: 0.01, eth_main: 0.005, trx_main: 50
};
// Dummy addresses for receive screen
const assetReceiveAddresses = {
    usdt_bnb: "0x12345AbCdEfGhIjKlMnOpQrStUvWxYz012345678", // BEP20
    usdt_tron: "TX123AbCdEfGhIjKlMnOpQrStUvWxYz0123456789", // TRC20
    usdt_eth: "0x98765FeDcBaJiHgfEdCbA9876543210FeDcBa987", // ERC20
    bnb_main: "bnb1grpf0955h0ykpz4q23j2x2m62m0s4z7p42f2x0", 
    eth_main: "0xABC123DEF456GHI789JKL012MNO345PQR678STU", 
    trx_main: "TABCDEFGHIJKLMNOPQRSTUVWXYZ1234567890abcd"  
};

// Dummy source address for purchases (to simulate receiving from an exchange)
const PURCHASE_SOURCE_ADDRESS = "0xExchAnge...SouRceAddr"; 

let dailyPercentageChange = -2.49; 
const transactionLog = []; 
const SELL_PROCESSING_FEE_PERCENTAGE = 0.001; // 0.1%

function formatCurrency(value) {
    const numericValue = Number(value);
    if (isNaN(numericValue)) { return '$0.00'; }
    return numericValue.toLocaleString('en-US', { style: 'currency', currency: 'USD' });
}

function calculateTotalUsdValue(balances, prices) {
    let totalValue = 0;
    for (const assetId in balances) {
        if (prices[assetId] !== undefined && !assetId.endsWith('_main')) {
            totalValue += balances[assetId] * prices[assetId];
        }
    }
    return totalValue;
}

function updateTotalBalanceUI() {
    const totalUsd = calculateTotalUsdValue(assetBalances, assetPrices);
    const mainTotalBalanceEl = document.getElementById('mainTotalBalance');
    if (mainTotalBalanceEl) mainTotalBalanceEl.textContent = formatCurrency(totalUsd);

    const mainBalanceChangeEl = document.getElementById('mainBalanceChange');
    if (mainBalanceChangeEl) {
        const changeAmount = totalUsd * (dailyPercentageChange / 100);
        const changeSign = dailyPercentageChange >= 0 ? '+' : ''; 
        const arrowClass = dailyPercentageChange >= 0 ? 'fa-arrow-up' : 'fa-arrow-down';
        const changeClass = dailyPercentageChange >= 0 ? 'positive' : 'negative';
        mainBalanceChangeEl.className = `balance-change ${changeClass}`;
        mainBalanceChangeEl.innerHTML = `<i class="fas ${arrowClass}"></i> ${formatCurrency(Math.abs(changeAmount))} (${changeSign}${dailyPercentageChange.toFixed(2)}%)`;
    }

    for (const assetId in assetBalances) {
        if (assetId.endsWith('_main')) continue; 
        const balanceEl = document.getElementById(`balance_${assetId}`);
        const usdValueEl = document.getElementById(`usd_value_${assetId}`);
        if (balanceEl && usdValueEl) {
            const isUSDT = assetId.startsWith('usdt');
            const displayBalance = assetBalances[assetId] || 0; 
            balanceEl.textContent = displayBalance.toLocaleString('en-US', {minimumFractionDigits: isUSDT ? 2 : 2, maximumFractionDigits: 8});
            usdValueEl.textContent = formatCurrency(displayBalance * (assetPrices[assetId] || 0));
        }
        const sendSelectBalanceEl = document.getElementById(`send_select_balance_${assetId}`);
        const sendSelectUsdEl = document.getElementById(`send_select_usd_${assetId}`);
        if(sendSelectBalanceEl && sendSelectUsdEl) {
            const isUSDT = assetId.startsWith('usdt');
            const displayBalance = assetBalances[assetId] || 0;
            sendSelectBalanceEl.textContent = displayBalance.toLocaleString('en-US', {minimumFractionDigits: isUSDT ? 2 : 2, maximumFractionDigits: 8});
            sendSelectUsdEl.textContent = formatCurrency(displayBalance * (assetPrices[assetId] || 0));
        }
    }
}

function addTransactionToLog(type, assetId, amount, addressDetail) {
    const coinName = assetId.split('_')[0].toUpperCase();
    const now = new Date();
    transactionLog.unshift({ type, assetId, coinName, amount, usdValue: Math.abs(amount) * (assetPrices[assetId] || 0), address: addressDetail, timestamp: now.toISOString(), dateGroup: now.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) });
    updateTotalBalanceUI();
}

function simulateSend(assetId, amount, toAddress) {
    if (assetBalances[assetId] !== undefined && assetBalances[assetId] >= amount) {
        assetBalances[assetId] -= amount;
        // Ensure toAddress is a string before calling substring
        const displayToAddress = typeof toAddress === 'string' ? `${toAddress.substring(0,7)}...${toAddress.substring(toAddress.length - 6)}` : "Invalid Address";
        addTransactionToLog("Sent", assetId, -amount, `To: ${displayToAddress}`);
        return true;
    } else { alert(`Insufficient balance to send ${amount} of ${assetId.split('_')[0].toUpperCase()}.`); return false; }
}

function goBackToPreviousScreenOrHome() { navigateTo(previousScreenForCoinDetail || 'screen-home'); }

function renderTransactionHistory(assetIdFilter = null) {
    const historyContainer = document.getElementById('transactionHistoryContainer');
    if (!historyContainer) {
        return;
    }
    historyContainer.innerHTML = ''; 
    const filteredLog = assetIdFilter ? transactionLog.filter(tx => tx.assetId === assetIdFilter) : transactionLog; 
    
    if (filteredLog.length === 0) {
        historyContainer.innerHTML = `<p style="text-align:center; color: var(--secondary-text); padding: 20px 0;">No transactions ${assetIdFilter ? 'for this asset' : ''} yet.</p>`;
        return;
    }

    const groupedTransactions = filteredLog.reduce((acc, tx) => { 
        const dateKey = tx.dateGroup; 
        if (!acc[dateKey]) acc[dateKey] = []; 
        acc[dateKey].push(tx); 
        return acc; 
    }, {});

    const today = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
    const yesterday = new Date(Date.now() - 86400000).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });

    Object.keys(groupedTransactions).sort((a,b) => new Date(b) - new Date(a)).forEach(dateKey => {
        const dateHeader = document.createElement('h4');
        if (dateKey === today) dateHeader.textContent = 'Today';
        else if (dateKey === yesterday) dateHeader.textContent = 'Yesterday';
        else dateHeader.textContent = dateKey;
        historyContainer.appendChild(dateHeader);

        groupedTransactions[dateKey].forEach(tx => {
            const item = document.createElement('div'); 
            item.classList.add('transaction-item');
            
            const isOutgoing = tx.amount < 0; 
            const amountClass = isOutgoing ? 'negative' : 'positive';
            
            let arrowIconClass = 'fa-exchange-alt'; 
            let displayTxType = tx.type; 
            let addressPrefix = "";

            if (tx.type === "Received") { 
                arrowIconClass = "fa-arrow-down"; 
                displayTxType = "Received"; 
                addressPrefix = "From: ";
            } else if (tx.type === "Sold") {
                arrowIconClass = "fa-store"; 
                displayTxType = "Sold";
                addressPrefix = "To: ";
            } else if (tx.type === "Sent") {
                arrowIconClass = "fa-arrow-up"; 
                displayTxType = "Sent"; 
                addressPrefix = "To: ";
            }
            
            const coinDecimals = (tx.coinName === 'ETH' || tx.coinName === 'BNB' || tx.coinName === 'TRX' ? 4 : 2) ;
            const formattedAmount = Number(Math.abs(tx.amount)).toFixed(coinDecimals);
            
            // Ensure tx.address is a string and handle prefixes correctly
            let finalDisplayAddress = tx.address;
            if (typeof tx.address === 'string') {
                if (!tx.address.toLowerCase().startsWith("from: ") && !tx.address.toLowerCase().startsWith("to: ")) {
                    finalDisplayAddress = `${addressPrefix}${tx.address}`;
                }
            } else {
                finalDisplayAddress = `${addressPrefix}Unknown Address`;
            }
            
            item.innerHTML = `
                <div class="transaction-icon-bg">
                    <i class="fas ${arrowIconClass}"></i>
                    <div class="transaction-success-tick"><i class="fas fa-check"></i></div>
                </div>
                <div class="transaction-details">
                    <span>${displayTxType} <span class="tx-coin-name">${tx.coinName}</span></span>
                    <span class="transaction-address">${finalDisplayAddress}</span>
                </div>
                <div class="transaction-amount ${amountClass}">
                    <span>${isOutgoing ? '-' : '+'}${formattedAmount} ${tx.coinName}</span>
                    <span class="transaction-usd-value">≈ ${formatCurrency(tx.usdValue)}</span>
                </div>`;
            historyContainer.appendChild(item);
        });
    });
}


function populateCoinDetailScreen(assetId) {
    const coin = assetId.split('_')[0].toUpperCase(); const network = assetId.split('_')[1] || 'Network'; const networkDisplayName = network.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase()).trim();
    document.getElementById('coinDetailName').textContent = coin; document.getElementById('coinDetailNetwork').textContent = networkDisplayName;
    const bepBadge = document.getElementById('coinDetailBep');
    if (network.toLowerCase().includes('bnb') || network.toLowerCase().includes('bep20')) { bepBadge.textContent = 'BEP20'; bepBadge.style.display = 'inline-block'; }
    else if (network.toLowerCase().includes('eth') || network.toLowerCase().includes('erc20')) { bepBadge.textContent = 'ERC20'; bepBadge.style.display = 'inline-block'; }
    else if (network.toLowerCase().includes('tron') || network.toLowerCase().includes('trc20')) { bepBadge.textContent = 'TRC20'; bepBadge.style.display = 'inline-block'; }
    else { bepBadge.style.display = 'none'; }
    const mainIcon = document.getElementById('coinDetailIcon');
    if (assetId.startsWith('usdt')) mainIcon.src = 'https://s2.coinmarketcap.com/static/img/coins/64x64/825.png';
    else mainIcon.src = `https://via.placeholder.com/54/grey/white?text=${coin.charAt(0)}`;
    mainIcon.alt = coin;
    const balance = assetBalances[assetId] || 0; const price = assetPrices[assetId] || 0;
    const isUSDTFamily = assetId.startsWith('usdt'); const decimalPlaces = isUSDTFamily ? 2 : (coin === 'ETH' || coin === 'BNB' || coin === 'TRX' ? 4 : 2);
    document.getElementById('coinDetailAmount').textContent = `${balance.toLocaleString('en-US', {minimumFractionDigits: decimalPlaces, maximumFractionDigits: 8})} ${coin}`;
    document.getElementById('coinDetailUsdValue').textContent = `≈ ${formatCurrency(balance * price)}`;
    document.getElementById('yieldCoinName').textContent = coin; document.getElementById('footerCoinName').textContent = coin; document.getElementById('footerCoinPrice').textContent = formatCurrency(price);
    const coinPriceChangeEl = document.getElementById('footerCoinChange'); const randomChange = (Math.random() * 4 - 2).toFixed(2);
    coinPriceChangeEl.textContent = `${randomChange >= 0 ? '+' : ''}${randomChange}%`; coinPriceChangeEl.className = `change ${randomChange >= 0 ? 'positive' : 'negative'}`;
    const sparkline = document.querySelector('#screen-coin-detail .sparkline polyline');
    if(sparkline) { let points = "0,15 "; for(let i = 1; i <= 10; i++) { points += `${i*10},${Math.floor(Math.random() * 20) + 5} `; } points += "100,15"; sparkline.setAttribute("points", points); sparkline.style.stroke = randomChange >=0 ? "var(--positive-green)" : "var(--negative-red)"; }
    renderTransactionHistory(assetId); 
    const sendButtonCoinDetail = document.getElementById('coinDetailSend');
    if (sendButtonCoinDetail) sendButtonCoinDetail.onclick = () => navigateTo('screen-send-details', { coin, network: networkDisplayName, assetId, icon: mainIcon.src });
    
    const sellButtonCoinDetail = document.getElementById('coinDetailSell');
    if (sellButtonCoinDetail) {
        sellButtonCoinDetail.onclick = () => {
            if ((assetBalances[assetId] || 0) > 0 && assetPrices[assetId]) { 
                navigateTo('screen-sell-amount', { 
                    assetId, 
                    coin, 
                    network: networkDisplayName, 
                    balance: assetBalances[assetId], 
                    icon: mainIcon.src, 
                    price: assetPrices[assetId] 
                });
            } else {
                alert(`You have no ${coin} to sell or it's not currently sellable.`);
            }
        };
    }
}

function validateSendFormAndUpdateButton() {
    const addressInput = document.getElementById('send-address'); const amountInput = document.getElementById('send-amount'); const nextButton = document.getElementById('sendDetailsNextButton'); const sendDetailsScreen = document.getElementById('screen-send-details'); const assetId = sendDetailsScreen.dataset.assetIdToSend;
    if (!addressInput || !amountInput || !nextButton ) return;
    const address = addressInput.value.trim(); const amount = parseFloat(amountInput.value); const currentBalance = assetId ? (assetBalances[assetId] || 0) : 0;
    const isAddressValid = address.length > 5; const isAmountValid = !isNaN(amount) && amount > 0; const hasSufficientBalance = assetId ? (amount <= currentBalance) : false;
    if (isAddressValid && isAmountValid && hasSufficientBalance) { nextButton.classList.remove('disabled-state'); nextButton.classList.add('enabled-state'); nextButton.disabled = false; }
    else { nextButton.classList.remove('enabled-state'); nextButton.classList.add('disabled-state'); nextButton.disabled = true; }
}

function validatePurchaseFormAndUpdateButton() {
    const amountInputEl = document.getElementById('purchase-amount-input-value'); const confirmButton = document.getElementById('confirmPurchaseAmountButton'); const purchaseScreenData = document.getElementById('screen-purchase-amount'); const assetId = purchaseScreenData.dataset.currentAssetId; const errorMessageEl = document.getElementById('purchaseErrorMessage');
    if (!amountInputEl || !confirmButton || !assetId || !errorMessageEl) return;
    const amountToSpendInFiat = parseFloat(amountInputEl.value); const MAX_FIAT_PURCHASE_LIMIT = 100000000;
    const isAmountValid = !isNaN(amountToSpendInFiat) && amountToSpendInFiat > 0; const withinLimit = amountToSpendInFiat <= MAX_FIAT_PURCHASE_LIMIT;
    if (isAmountValid && withinLimit) { confirmButton.classList.remove('disabled-state'); confirmButton.classList.add('enabled-state'); confirmButton.disabled = false; errorMessageEl.style.display = 'none'; }
    else { confirmButton.classList.remove('enabled-state'); confirmButton.classList.add('disabled-state'); confirmButton.disabled = true; if (amountInputEl.value.trim() !== "" && !isAmountValid) { errorMessageEl.textContent = 'Please enter a valid amount.'; errorMessageEl.style.display = 'block'; } else if (!withinLimit && amountToSpendInFiat > 0) { errorMessageEl.textContent = 'Purchase amount exceeds limit.'; errorMessageEl.style.display = 'block'; } else { errorMessageEl.style.display = 'none'; } }
}

function populateSelectPurchaseAssetScreen() { 
    const container = document.getElementById('purchaseCryptoListContainer'); if (!container) return; container.innerHTML = ''; let hasAssets = false;
    for (const assetId in assetPrices) {
        if (assetId.endsWith('_main')) continue; hasAssets = true;
        const coinName = assetId.split('_')[0].toUpperCase(); const networkName = assetId.split('_')[1] ? assetId.split('_')[1].replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase()).trim() : 'Mainnet';
        let iconSrc = `https://via.placeholder.com/40/grey/white?text=${coinName.charAt(0)}`;
        if (assetId.startsWith('usdt')) iconSrc = 'https://s2.coinmarketcap.com/static/img/coins/64x64/825.png';
        const item = document.createElement('div'); item.classList.add('crypto-list-item'); item.dataset.assetId = assetId; item.dataset.coin = coinName; item.dataset.network = networkName; item.dataset.iconSrc = iconSrc; item.dataset.price = assetPrices[assetId];
        let iconHtml = `<img src="${iconSrc}" alt="${coinName}" class="coin-icon ${assetId.startsWith('usdt') ? 'main-asset-icon' : ''}">`;
        if (assetId.startsWith('usdt')) { iconHtml = `<div class="coin-icon-wrapper usdt-circular-icon"><img src="${iconSrc}" alt="${coinName}" class="coin-icon main-asset-icon">`; if (assetId === 'usdt_bnb') iconHtml += `<img src="https://s2.coinmarketcap.com/static/img/coins/64x64/1839.png" alt="BNB SC Overlay" class="coin-overlay-icon bnb-chain-overlay">`; else if (assetId === 'usdt_tron') iconHtml += `<img src="https://s2.coinmarketcap.com/static/img/coins/64x64/1958.png" alt="Tron Overlay" class="coin-overlay-icon tron-chain-overlay">`; else if (assetId === 'usdt_eth') iconHtml += `<img src="https://s2.coinmarketcap.com/static/img/coins/64x64/1027.png" alt="Ethereum Overlay" class="coin-overlay-icon eth-chain-overlay">`; iconHtml += `</div>`; }
        else { iconHtml = `<div class="coin-icon-wrapper"><img src="${iconSrc}" alt="${coinName}" class="coin-icon"></div>`;}
        
        item.innerHTML = `${iconHtml}<div class="info"><div class="name-network-line"><span class="name main-token-name">${coinName}</span><span class="network-tag">${networkName}</span></div></div><div class="balance"><span class="usd-value">Price: ${formatCurrency(assetPrices[assetId] || 0)}</span></div>`;
        item.addEventListener('click', () => navigateTo('screen-purchase-amount', { 
            assetId, 
            coin: coinName, 
            network: networkName, 
            balance: assetBalances[assetId] || 0, 
            icon: iconSrc, 
            price: assetPrices[assetId]
        }));
        container.appendChild(item);
    }
    if (!hasAssets) container.innerHTML = '<p style="text-align:center; color: var(--secondary-text);">No assets available for purchase.</p>';
}

function populateSellAssetList() { 
    const container = document.getElementById('sellCryptoListContainer');
    const searchInput = document.getElementById('sellCoinSearch');
    if (!container) return;
    container.innerHTML = '';
    let hasAssetsToSell = false;
    const searchTerm = searchInput ? searchInput.value.toLowerCase() : '';

    for (const assetId in assetBalances) {
        if (assetId.endsWith('_main') || assetBalances[assetId] <= 0 || !assetPrices[assetId]) continue;

        const coinName = assetId.split('_')[0].toUpperCase();
        const networkName = assetId.split('_')[1] ? assetId.split('_')[1].replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase()).trim() : 'Mainnet';
        
        if (searchTerm && !coinName.toLowerCase().includes(searchTerm) && !networkName.toLowerCase().includes(searchTerm)) {
            continue;
        }
        
        hasAssetsToSell = true;
        let iconSrc = `https://via.placeholder.com/40/grey/white?text=${coinName.charAt(0)}`;
        let iconHtml = '';

        if (assetId.startsWith('usdt')) {
            iconSrc = 'https://s2.coinmarketcap.com/static/img/coins/64x64/825.png';
            iconHtml = `<div class="coin-icon-wrapper usdt-circular-icon"><img src="${iconSrc}" alt="${coinName}" class="coin-icon main-asset-icon">`;
            if (assetId === 'usdt_bnb') iconHtml += `<img src="https://s2.coinmarketcap.com/static/img/coins/64x64/1839.png" alt="BNB SC Overlay" class="coin-overlay-icon bnb-chain-overlay">`;
            else if (assetId === 'usdt_tron') iconHtml += `<img src="https://s2.coinmarketcap.com/static/img/coins/64x64/1958.png" alt="Tron Overlay" class="coin-overlay-icon tron-chain-overlay">`;
            else if (assetId === 'usdt_eth') iconHtml += `<img src="https://s2.coinmarketcap.com/static/img/coins/64x64/1027.png" alt="Ethereum Overlay" class="coin-overlay-icon eth-chain-overlay">`;
            iconHtml += `</div>`;
        } else {
             iconHtml = `<div class="coin-icon-wrapper"><img src="${iconSrc}" alt="${coinName}" class="coin-icon"></div>`;
        }
        
        const item = document.createElement('div');
        item.classList.add('crypto-list-item');
        item.dataset.assetId = assetId;

        const balance = assetBalances[assetId];
        const price = assetPrices[assetId];
        const isUSDT = assetId.startsWith('usdt');
        const coinDecimals = isUSDT ? 2 : (coinName === 'ETH' || coinName === 'BNB' || coinName === 'TRX' ? 4 : 2);
        const balanceFormatted = balance.toLocaleString('en-US', {minimumFractionDigits: coinDecimals, maximumFractionDigits: 8});
        const usdValueFormatted = formatCurrency(balance * price);

        item.innerHTML = `
            ${iconHtml}
            <div class="info">
                <div class="name-network-line">
                    <span class="name main-token-name">${coinName}</span>
                    <span class="network-tag">${networkName}</span>
                </div>
            </div>
            <div class="balance">
                <span class="amount">${balanceFormatted}</span>
                <span class="usd-value">${usdValueFormatted}</span>
            </div>
        `;
        item.addEventListener('click', () => navigateTo('screen-sell-amount', { 
            assetId,
            coin: coinName,
            network: networkName,
            balance: assetBalances[assetId],
            icon: iconSrc,
            price: assetPrices[assetId]
        }));
        container.appendChild(item);
    }

    if (!hasAssetsToSell && !searchTerm) {
        container.innerHTML = '<p style="text-align:center; color: var(--secondary-text); padding: 20px 0;">You have no assets to sell.</p>';
    } else if (!hasAssetsToSell && searchTerm) {
        container.innerHTML = `<p style="text-align:center; color: var(--secondary-text); padding: 20px 0;">No assets found for "${searchTerm}".</p>`;
    }
}

function validateSellAmountAndUpdateButton() { 
    const amountInputEl = document.getElementById('sell-amount-input-value');
    const previewButton = document.getElementById('previewSellButton');
    const sellScreenData = document.getElementById('screen-sell-amount');
    const errorMessageEl = document.getElementById('sellErrorMessage');

    if (!amountInputEl || !previewButton || !sellScreenData || !errorMessageEl) return;

    const currentBalance = parseFloat(sellScreenData.dataset.currentCoinBalance) || 0;
    const amountToSell = parseFloat(amountInputEl.value) || 0;

    const isAmountValid = !isNaN(amountToSell) && amountToSell > 0;
    const hasSufficientBalance = amountToSell <= currentBalance;
    
    if (isAmountValid && hasSufficientBalance) {
        previewButton.classList.remove('disabled-state');
        previewButton.classList.add('enabled-state');
        previewButton.disabled = false;
        errorMessageEl.textContent = ''; 
        errorMessageEl.style.display = 'none';
    } else {
        previewButton.classList.remove('enabled-state');
        previewButton.classList.add('disabled-state');
        previewButton.disabled = true;
        if (amountInputEl.value.trim() !== "" && !isAmountValid && amountToSell !==0) { 
            errorMessageEl.textContent = 'Please enter a valid amount.';
            errorMessageEl.style.display = 'block';
        } else if (amountToSell > 0 && !hasSufficientBalance) {
            errorMessageEl.textContent = 'Insufficient balance.';
            errorMessageEl.style.display = 'block';
        } else {
            errorMessageEl.textContent = '';
            errorMessageEl.style.display = 'none';
        }
    }
}

function populateReceiveAssetList() {
    const container = document.getElementById('receiveCryptoListContainer');
    if (!container) return;
    container.innerHTML = ''; 

    const assetsToShow = ['usdt_bnb', 'usdt_tron', 'usdt_eth', 'bnb_main', 'eth_main', 'trx_main']; 
    const searchInput = document.getElementById('receiveCoinSearch');
    const searchTerm = searchInput ? searchInput.value.toLowerCase() : '';
    let foundAssets = false;

    assetsToShow.forEach(assetId => {
        const coinName = assetId.split('_')[0].toUpperCase();
        const networkFullName = assetId.split('_')[1] ? assetId.split('_')[1].replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase()).trim() : 'Mainnet';
        const networkShortName = networkFullName.split(' ')[0]; 
        
        if (searchTerm && 
            !coinName.toLowerCase().includes(searchTerm) && 
            !networkFullName.toLowerCase().includes(searchTerm) &&
            !networkShortName.toLowerCase().includes(searchTerm) &&
            !assetId.toLowerCase().includes(searchTerm) ) {
            return; 
        }
        foundAssets = true;

        const address = assetReceiveAddresses[assetId] || 'N/A (Address not configured)';

        let iconSrc = `https://via.placeholder.com/38/grey/white?text=${coinName.charAt(0)}`;
        let iconHtml = '';

        if (assetId.startsWith('usdt')) {
            iconSrc = 'https://s2.coinmarketcap.com/static/img/coins/64x64/825.png';
            iconHtml = `<div class="coin-icon-wrapper usdt-circular-icon"><img src="${iconSrc}" alt="${coinName}" class="coin-icon main-asset-icon">`;
            if (assetId === 'usdt_bnb') iconHtml += `<img src="https://s2.coinmarketcap.com/static/img/coins/64x64/1839.png" alt="BNB SC Overlay" class="coin-overlay-icon">`;
            else if (assetId === 'usdt_tron') iconHtml += `<img src="https://s2.coinmarketcap.com/static/img/coins/64x64/1958.png" alt="Tron Overlay" class="coin-overlay-icon">`;
            else if (assetId === 'usdt_eth') iconHtml += `<img src="https://s2.coinmarketcap.com/static/img/coins/64x64/1027.png" alt="Ethereum Overlay" class="coin-overlay-icon">`;
            iconHtml += `</div>`;
        } else if (assetId.startsWith('bnb')) { 
            iconSrc = 'https://s2.coinmarketcap.com/static/img/coins/64x64/1839.png';
            iconHtml = `<div class="coin-icon-wrapper"><img src="${iconSrc}" alt="${coinName}" class="coin-icon main-asset-icon"></div>`;
        } else if (assetId.startsWith('eth')) { 
            iconSrc = 'https://s2.coinmarketcap.com/static/img/coins/64x64/1027.png';
            iconHtml = `<div class="coin-icon-wrapper"><img src="${iconSrc}" alt="${coinName}" class="coin-icon main-asset-icon"></div>`;
        } else if (assetId.startsWith('trx')) { 
            iconSrc = 'https://s2.coinmarketcap.com/static/img/coins/64x64/1958.png';
            iconHtml = `<div class="coin-icon-wrapper"><img src="${iconSrc}" alt="${coinName}" class="coin-icon main-asset-icon"></div>`;
        }
         else { 
             iconHtml = `<div class="coin-icon-wrapper"><img src="${iconSrc}" alt="${coinName}" class="coin-icon"></div>`;
        }


        const item = document.createElement('div');
        item.classList.add('selectable-crypto-item'); 
        item.innerHTML = `
            ${iconHtml}
            <div class="info">
                <span class="name">${coinName} <span class="sub-name">${networkFullName}</span></span>
                <span class="address" data-address="${address}">${address.substring(0, 10)}...${address.substring(address.length - 10)}</span>
            </div>
            <div class="actions">
                <img src="https://cdn-icons-png.flaticon.com/128/6927/6927609.png" alt="Show QR" class="qr-code-icon" onclick="alert('Show QR for ${address} (Not implemented)')">
                <i class="far fa-copy" onclick="navigator.clipboard.writeText('${address}'); alert('Address Copied!');"></i>
            </div>
        `;
        container.appendChild(item);
    });

    if (!foundAssets) {
        container.innerHTML = `<p style="text-align:center; color: var(--secondary-text); padding: 20px 0;">No assets found${searchTerm ? ' for "' + searchTerm + '"' : ''}.</p>`;
    }
}


function navigateTo(screenId, params = {}, skipHistoryPush = false) {
    const currentActiveScreen = document.querySelector('.screen.active');
    if (currentActiveScreen && (screenId === 'screen-coin-detail' || screenId === 'screen-purchase-amount' || screenId === 'screen-sell-amount') && currentActiveScreen.id !== screenId) { 
        previousScreenForCoinDetail = currentActiveScreen.id; 
    }
    const screens = document.querySelectorAll('.screen'); screens.forEach(screen => screen.classList.remove('active'));
    const activeScreen = document.getElementById(screenId);
    if (activeScreen) { activeScreen.classList.add('active'); if (!skipHistoryPush && navigationHistory[navigationHistory.length - 1] !== screenId) { navigationHistory.push(screenId); } }
    const navItems = document.querySelectorAll('.bottom-nav .nav-item'); navItems.forEach(item => item.classList.remove('active'));
    let currentNavItem = document.querySelector(`.bottom-nav .nav-item[onclick*="'${screenId}'"]`); if (currentNavItem) { currentNavItem.classList.add('active');}

    if (screenId === 'screen-coin-detail' && params.assetId) { populateCoinDetailScreen(params.assetId); }
    else if (screenId === 'screen-send-details' && params.coin) {
        const titleEl = document.getElementById('send-details-title'), amountIn = document.getElementById('send-amount'), addrIn = document.getElementById('send-address'), tokenSym = document.getElementById('send-token-symbol'), approxUsd = document.getElementById('send-approx-usd'), screenData = document.getElementById('screen-send-details');
        let title = `Send ${params.coin}`; if (params.network) title += ` (${params.network.replace(' Mainnet','')})`;
        if (titleEl) titleEl.textContent = title; if (tokenSym) tokenSym.textContent = params.coin; if (addrIn) addrIn.value = '';
        if (amountIn) { amountIn.placeholder = `${params.coin} Amount`; amountIn.value = ''; amountIn.oninput = () => { const amt = parseFloat(amountIn.value) || 0, price = assetPrices[params.assetId] || 0; if (approxUsd) approxUsd.textContent = `≈ ${formatCurrency(amt * price)}`; validateSendFormAndUpdateButton(); }; if(addrIn) addrIn.oninput = validateSendFormAndUpdateButton; }
        if (approxUsd) approxUsd.textContent = `≈ $0.00`;
        if(screenData) { screenData.dataset.coinToSend = params.coin; screenData.dataset.assetIdToSend = params.assetId; screenData.dataset.networkToSend = params.network; }
        validateSendFormAndUpdateButton();
    } else if (screenId === 'screen-select-purchase-asset') { 
        populateSelectPurchaseAssetScreen(); 
        const searchInput = document.getElementById('purchaseCoinSearch');
        if (searchInput) {
             searchInput.value = ''; 
             searchInput.oninput = populateSelectPurchaseAssetScreen;
        }
    } else if (screenId === 'screen-purchase-amount' && params.assetId) {
        const scr = document.getElementById('screen-purchase-amount'); 
        scr.dataset.currentAssetId = params.assetId; 
        scr.dataset.currentCoinPrice = params.price;
        
        const confirmButton = document.getElementById('confirmPurchaseAmountButton');
        confirmButton.textContent = 'Purchase'; 
        
        document.getElementById('purchaseAmountCoinName').textContent = `Purchase ${params.coin}`;
        let netDisp = params.network; 
        if (params.assetId.includes('bnb')) netDisp = `BEP20 | ${params.network.replace('BEP20','').trim()}`; 
        else if (params.assetId.includes('eth')) netDisp = `ERC20 | ${params.network.replace('ERC20','').trim()}`; 
        else if (params.assetId.includes('tron')) netDisp = `TRC20 | ${params.network.replace('TRC20','').trim()}`;
        document.getElementById('purchaseAmountNetworkProtocol').textContent = netDisp.includes('|') ? netDisp.split(' | ')[0] : netDisp.split(' ')[0]; 
        document.getElementById('purchaseAmountNetworkName').textContent = netDisp.includes('|') ? netDisp.split(' | ')[1] : (netDisp.split(' ').length > 1 ? netDisp.substring(netDisp.indexOf(" ") + 1) : '');

        const curBal = assetBalances[params.assetId] || 0; 
        const coinDec = (params.coin === 'ETH' || params.coin === 'BNB' || params.coin === 'TRX' ? 4 : 2);
        document.getElementById('purchaseCoinCurrentBalance').textContent = `${Number(curBal).toFixed(coinDec)} ${params.coin}`;
        
        const amtIn = document.getElementById('purchase-amount-input-value');
        const eqAmtDisp = document.getElementById('purchaseEquivalentAmountDisplay');
        const purCoinSymDisp = document.getElementById('purchaseAmountCoinSymbolDisplay'); 
        const purInSym = document.getElementById('purchaseAmountInputSymbol'); 

        purInSym.textContent = '$'; 
        purCoinSymDisp.style.display = 'none'; 
        amtIn.value = '0'; 
        amtIn.placeholder = '0.00'; 
        eqAmtDisp.textContent = `≈ 0.00 ${params.coin}`; 
        document.getElementById('purchaseErrorMessage').style.display = 'none';


        amtIn.oninput = () => {
            validatePurchaseFormAndUpdateButton(); 
            const fiatAmt = parseFloat(amtIn.value) || 0;
            const price = parseFloat(scr.dataset.currentCoinPrice) || 0;
            const coinEq = price > 0 ? fiatAmt / price : 0;
            const coinEqDec = (params.coin === 'ETH' || params.coin === 'BNB' || params.coin === 'TRX' ? 6 : 4);
            eqAmtDisp.textContent = `≈ ${coinEq.toFixed(coinEqDec)} ${params.coin}`;
        };
        validatePurchaseFormAndUpdateButton(); 
    } else if (screenId === 'screen-sell') { 
        populateSellAssetList();
        const searchInput = document.getElementById('sellCoinSearch');
        if (searchInput) {
             searchInput.value = ''; 
             searchInput.oninput = populateSellAssetList;
        }
    } else if (screenId === 'screen-sell-amount' && params.assetId) { 
        const scr = document.getElementById('screen-sell-amount');
        scr.dataset.currentAssetId = params.assetId;
        scr.dataset.currentCoinPrice = params.price;
        scr.dataset.currentCoinBalance = params.balance; 
        scr.dataset.currentNetworkName = params.network;

        document.getElementById('sellAmountCoinName').textContent = `Sell ${params.coin}`;
        let netDisp = params.network;
        if (params.assetId.includes('bnb')) netDisp = `BEP20 | ${params.network.replace('BEP20','').trim()}`; 
        else if (params.assetId.includes('eth')) netDisp = `ERC20 | ${params.network.replace('ERC20','').trim()}`; 
        else if (params.assetId.includes('tron')) netDisp = `TRC20 | ${params.network.replace('TRC20','').trim()}`;
        document.getElementById('sellAmountNetworkProtocol').textContent = netDisp.includes('|') ? netDisp.split(' | ')[0] : netDisp.split(' ')[0]; 
        document.getElementById('sellAmountNetworkName').textContent = netDisp.includes('|') ? netDisp.split(' | ')[1] : (netDisp.split(' ').length > 1 ? netDisp.substring(netDisp.indexOf(" ") + 1) : '');


        const coinDec = (params.coin === 'ETH' || params.coin === 'BNB' || params.coin === 'TRX' ? 4 : 2);
        document.getElementById('sellCoinCurrentBalance').textContent = `${Number(params.balance).toFixed(coinDec)} ${params.coin}`;
        document.getElementById('sellAmountCoinSymbolDisplay').textContent = params.coin;

        const amountInputEl = document.getElementById('sell-amount-input-value');
        const equivalentAmountDisplayEl = document.getElementById('sellEquivalentAmountDisplay');
        amountInputEl.value = ''; 
        amountInputEl.placeholder = '0.00';
        equivalentAmountDisplayEl.textContent = `≈ $0.00`;
        document.getElementById('sellErrorMessage').style.display = 'none';


        amountInputEl.oninput = () => {
            const coinAmount = parseFloat(amountInputEl.value) || 0;
            const price = parseFloat(scr.dataset.currentCoinPrice) || 0;
            equivalentAmountDisplayEl.textContent = `≈ ${formatCurrency(coinAmount * price)}`;
            validateSellAmountAndUpdateButton();
        };
        validateSellAmountAndUpdateButton(); 
    } else if (screenId === 'screen-sell-confirmation' && params.assetId) { 
        const { assetId, coinAmountToSell, coinName, networkName, price } = params;
        const usdEquivalent = coinAmountToSell * price;
        const processingFee = usdEquivalent * SELL_PROCESSING_FEE_PERCENTAGE;
        const totalReceive = usdEquivalent - processingFee;

        const coinDec = (coinName === 'ETH' || coinName === 'BNB' || coinName === 'TRX' ? 4 : 2);

        document.getElementById('confirmSellCoinAmount').textContent = `-${coinAmountToSell.toFixed(coinDec)} ${coinName}`;
        document.getElementById('confirmSellUsdEquivalent').textContent = `≈ ${formatCurrency(usdEquivalent)}`;
        document.getElementById('confirmSellAsset').textContent = `${coinName} (${networkName.replace(' Mainnet','')})`;
        document.getElementById('confirmSellFromWallet').textContent = `My Wallet`; 
        document.getElementById('confirmSellReceivingTo').textContent = `USD Balance`; 
        document.getElementById('sellFeePercentageRate').textContent = (SELL_PROCESSING_FEE_PERCENTAGE * 100).toFixed(1);
        document.getElementById('confirmSellProcessingFee').textContent = formatCurrency(processingFee);
        document.getElementById('confirmSellTotalReceive').textContent = formatCurrency(totalReceive);

        const confirmButton = document.getElementById('confirmSellFinalButton');
        confirmButton.onclick = () => { 
            showProcessingModal();
            setTimeout(() => {
                if (assetBalances[assetId] !== undefined && assetBalances[assetId] >= coinAmountToSell) {
                    assetBalances[assetId] -= coinAmountToSell;
                    const displaySoldTo = `To USD Balance`;
                    addTransactionToLog("Sold", assetId, -coinAmountToSell, displaySoldTo);
                    updateTotalBalanceUI(); 
                    closeProcessingModal();
                    navigateTo('screen-home'); 
                } else {
                    closeProcessingModal();
                    alert("Error processing sale. Insufficient balance or asset not found.");
                    navigateTo('screen-sell'); 
                }
            }, 3000); 
        };
    } else if (screenId === 'screen-receive') {
        populateReceiveAssetList();
        const searchInput = document.getElementById('receiveCoinSearch');
        if (searchInput) {
             searchInput.value = '';
             searchInput.oninput = populateReceiveAssetList; 
        }
    }


    if (screenId === 'screen-send-select' || screenId === 'screen-home' || screenId === 'screen-sell') { updateTotalBalanceUI(); }
    if (activeScreen) { const contentArea = activeScreen.querySelector('.content'); if (contentArea) contentArea.scrollTop = 0; else activeScreen.scrollTop = 0; }
}

function goBack() { if (navigationHistory.length > 1) { navigationHistory.pop(); const prevScreenId = navigationHistory[navigationHistory.length - 1]; navigateTo(prevScreenId, {}, true); } else if (navigationHistory.length === 0 || (navigationHistory.length === 1 && navigationHistory[0] !== 'screen-home')) { navigateTo('screen-home'); } }
function openTab(evt, tabContentId) { let i, tabcontent, tablinks; const currentScreen = evt.target.closest('.screen'); if (!currentScreen) return; tabcontent = currentScreen.getElementsByClassName("tab-content"); for (i = 0; i < tabcontent.length; i++) { tabcontent[i].classList.remove("active"); } tablinks = currentScreen.getElementsByClassName("tab-link"); for (i = 0; i < tablinks.length; i++) { tablinks[i].classList.remove("active"); } const targetTabContent = currentScreen.querySelector('#' + tabContentId); if (targetTabContent) { targetTabContent.classList.add("active"); } evt.currentTarget.classList.add("active"); }

function prepareTransferConfirmationScreen(params) {
    const { amountToSend, assetId, toAddress, coinName, networkName } = params; 
    const isUSDT = assetId.startsWith('usdt'); 
    const coinDecimals = isUSDT ? 2 : (coinName === 'ETH' || coinName === 'BNB' || coinName === 'TRX' ? 4 : 2);
    document.getElementById('confirmTransferCoinAmount').textContent = `-${amountToSend.toFixed(coinDecimals)} ${coinName}`; document.getElementById('confirmTransferUsdEquivalent').textContent = `≈ ${formatCurrency(amountToSend * (assetPrices[assetId] || 0))}`;
    let networkProtocol = "Token"; if (assetId.includes('bnb')) networkProtocol = 'BEP20'; else if (assetId.includes('eth')) networkProtocol = 'ERC20'; else if (assetId.includes('tron')) networkProtocol = 'TRC20';
    document.getElementById('confirmAsset').textContent = `${coinName} (${networkName.replace(' Mainnet','')}) - ${networkProtocol}`; document.getElementById('confirmWallet').innerHTML = `My Wallet<br>0xd8519...02fe88`; document.getElementById('confirmToAddress').textContent = toAddress ? `${toAddress.substring(0, 7)}...${toAddress.substring(toAddress.length - 6)}` : 'N/A';
    let feeCoin = 'BNB'; let feeCoinAssetId = 'bnb_main'; let feeAmount = 0.0000517;
    if (networkName && networkName.toLowerCase().includes('ethereum')) { feeCoin = 'ETH'; feeCoinAssetId = 'eth_main'; feeAmount = 0.00021; } else if (networkName && networkName.toLowerCase().includes('tron')) { feeCoin = 'TRX'; feeCoinAssetId = 'trx_main'; feeAmount = 1.0; } 
    
    const feeUsd = feeAmount * (assetPrices[feeCoinAssetId] || 0); 
    
    document.getElementById('confirmNetworkFee').textContent = `${feeAmount.toFixed(feeCoin === 'TRX' ? 1 : 8)} ${feeCoin} (≈${formatCurrency(feeUsd)})`;

    const totalAmountInUsd = (amountToSend * (assetPrices[assetId] || 0)) + ( (assetId === feeCoinAssetId) ? 0 : feeUsd ); 
    document.getElementById('confirmMaxTotal').textContent = formatCurrency(totalAmountInUsd);
    
    const feeWarnMsg = document.getElementById('feeWarningMessage'), feeWarnCoin = document.getElementById('feeWarningCoin'), confSendBtn = document.getElementById('confirmSendFinalButton'), topUpBtn = document.getElementById('topUpFeeButton'), topUpCoin = document.getElementById('topUpFeeCoin');
    
    let requiredFeeBalance = feeAmount;
    let hasSufficientFeeCoin = (assetBalances[feeCoinAssetId] !== undefined && assetBalances[feeCoinAssetId] >= requiredFeeBalance);
    if (assetId === feeCoinAssetId) { 
        hasSufficientFeeCoin = (assetBalances[feeCoinAssetId] !== undefined && assetBalances[feeCoinAssetId] >= (amountToSend + requiredFeeBalance));
    }

    if (!hasSufficientFeeCoin) { 
        feeWarnMsg.style.display = 'flex'; 
        feeWarnCoin.textContent = `${feeCoin}`; 
        confSendBtn.style.display = 'none'; 
        topUpBtn.style.display = 'block'; 
        topUpCoin.textContent = `${feeCoin}`; 
    } else { 
        feeWarnMsg.style.display = 'none'; 
        confSendBtn.style.display = 'block'; 
        topUpBtn.style.display = 'none'; 
    }
    navigateTo('screen-transfer-confirmation');
}

function showProcessingModal() { const modal = document.getElementById('processingModal'); if (modal) { modal.style.display = 'flex'; setTimeout(() => { modal.classList.add('active'); }, 10); } }
function closeProcessingModal() { const modal = document.getElementById('processingModal'); if (modal) { modal.classList.remove('active'); setTimeout(() => { modal.style.display = 'none'; }, 300); } }

document.addEventListener('DOMContentLoaded', () => {
    assetBalances.usdt_bnb = 1250.75; assetBalances.usdt_tron = 850.50; assetBalances.usdt_eth = 2100.00;
    assetBalances.bnb_main = 0.1; assetBalances.eth_main = 0.05; assetBalances.trx_main = 150; 
    
    addTransactionToLog("Sent", "usdt_bnb", -50.00, "To: 0xAbCdE...fGhIjK"); 

    updateTotalBalanceUI(); 
    navigateTo('screen-home'); 
    
    document.querySelectorAll('.bottom-nav .nav-item, .action-icons .action-item').forEach(item => { 
        const origOnclick = item.getAttribute('onclick'); 
        if (origOnclick && origOnclick.startsWith("navigateTo")) { 
            item.onclick = (e) => { 
                e.preventDefault(); 
                const match = origOnclick.match(/navigateTo\('([^']+)'(?:,\s*({[\s\S]*?}H?))?\)/);
                if (match && match[1]) { 
                    const scrId = match[1]; 
                    let params = {}; 
                    if (match[2]) { 
                        try { 
                            let paramsString = match[2].replace(/'/g, '"'); 
                            paramsString = paramsString.replace(/(\w+)\s*:/g, '"$1":'); 
                            params = JSON.parse(paramsString); 
                        } catch (err) { 
                            console.error("Error parsing params from onclick: ", err, "Original string:", match[2], "On item:", item); 
                        } 
                    } 
                    if (['screen-home', 'screen-trending-tokens', 'screen-swap', 'screen-earn', 'screen-discover'].includes(scrId)) { 
                        navigationHistory = [scrId]; 
                    } 
                    navigateTo(scrId, params); 
                } else {
                    console.warn("Could not parse navigateTo from onclick:", origOnclick, "On item:", item);
                }
            }; 
        } 
    });
    
    const sendNextBtn = document.getElementById('sendDetailsNextButton'); if (sendNextBtn) { sendNextBtn.addEventListener('click', () => { if (sendNextBtn.classList.contains('disabled-state') || sendNextBtn.disabled) return; const scrData = document.getElementById('screen-send-details'), assetId = scrData.dataset.assetIdToSend, coinName = scrData.dataset.coinToSend, netName = scrData.dataset.networkToSend, amtIn = document.getElementById('send-amount'), addrIn = document.getElementById('send-address'), amtToSend = parseFloat(amtIn.value), toAddr = addrIn.value.trim(); if (!assetId || !toAddr || isNaN(amtToSend) || amtToSend <= 0 || assetBalances[assetId] < amtToSend) { alert("Please ensure all fields are correctly filled and you have sufficient balance."); validateSendFormAndUpdateButton(); return; } prepareTransferConfirmationScreen({ amountToSend: amtToSend, assetId, toAddress: toAddr, coinName, networkName: netName }); }); }
    const confSendFinalBtn = document.getElementById('confirmSendFinalButton'); if (confSendFinalBtn) { confSendFinalBtn.addEventListener('click', () => { const scrData = document.getElementById('screen-send-details'), assetId = scrData.dataset.assetIdToSend, toAddr = document.getElementById('send-address').value.trim(), amtIn = document.getElementById('send-amount'), amtToSend = parseFloat(amtIn.value); showProcessingModal(); setTimeout(() => { if (simulateSend(assetId, amtToSend, toAddr)) { closeProcessingModal(); populateCoinDetailScreen(assetId); navigateTo('screen-coin-detail', { assetId }, true); } else { closeProcessingModal(); navigateTo('screen-send-details', { coin: scrData.dataset.coinToSend, network: scrData.dataset.networkToSend, assetId }); } updateTotalBalanceUI(); }, 3000); }); }
    const viewDetailsBtn = document.getElementById('viewTransactionDetailsBtn'); if(viewDetailsBtn) viewDetailsBtn.onclick = () => { alert("View transaction details (not implemented)."); closeProcessingModal(); };
    document.querySelectorAll('#screen-home .crypto-list-item').forEach(item => { const assetId = item.dataset.assetId; if (assetId) item.onclick = () => navigateTo('screen-coin-detail', { assetId }); });
    document.querySelectorAll('#screen-send-select .crypto-list-item').forEach(item => { const coin = item.dataset.coin, net = item.dataset.network, assetId = item.dataset.assetId, icon = item.dataset.iconSrc; if(coin && assetId) item.onclick = () => navigateTo('screen-send-details', { coin, network: net || '', assetId, icon: icon || item.querySelector('img.main-asset-icon, img.coin-icon')?.src }); });
    const maxBtn = document.querySelector('#screen-send-details .max-btn-inline'), amtInForMax = document.getElementById('send-amount'); if (maxBtn && amtInForMax) { maxBtn.onclick = () => { const scrData = document.getElementById('screen-send-details'), assetId = scrData.dataset.assetIdToSend; if (assetId && assetBalances[assetId] !== undefined) { const maxBal = assetBalances[assetId], isU = assetId.startsWith('usdt'), coinN = assetId.split('_')[0].toUpperCase(); const coinDecimals = isU ? 2 : (coinN === 'ETH' || coinN === 'BNB' || coinN === 'TRX' ? 4 : 2); amtInForMax.value = maxBal.toFixed(coinDecimals); const ev = new Event('input', { bubbles: true, cancelable: true }); amtInForMax.dispatchEvent(ev); } else { amtInForMax.value = '0'; const approxEl = document.getElementById('send-approx-usd'); if(approxEl) approxEl.textContent = '≈ $0.00'; validateSendFormAndUpdateButton(); } }; }
    const pasteBtn = document.querySelector('#screen-send-details .paste-btn-inline'), addrInForPaste = document.getElementById('send-address'); if (pasteBtn && addrInForPaste) { pasteBtn.onclick = async () => { try { if (!navigator.clipboard || !navigator.clipboard.readText) { alert("Clipboard API not supported."); return; } const text = await navigator.clipboard.readText(); addrInForPaste.value = text; validateSendFormAndUpdateButton(); } catch (err) { console.error('Paste error: ', err); alert('Failed to paste.'); } }; }
    
    const confirmPurchaseBtn = document.getElementById('confirmPurchaseAmountButton'); 
    if (confirmPurchaseBtn) { 
        confirmPurchaseBtn.onclick = () => { 
            if (confirmPurchaseBtn.classList.contains('disabled-state') || confirmPurchaseBtn.disabled) return; 
            
            const scrData = document.getElementById('screen-purchase-amount');
            const assetId = scrData.dataset.currentAssetId;
            const fiatAmt = parseFloat(document.getElementById('purchase-amount-input-value').value);
            const price = parseFloat(scrData.dataset.currentCoinPrice);
             
            if (!assetId || isNaN(fiatAmt) || fiatAmt <= 0 || isNaN(price) || price <= 0) { 
                alert("Invalid amount or asset for purchasing."); return; 
            } 
            const coinAmtBought = fiatAmt / price;
            
            showProcessingModal(); 
            setTimeout(() => {  
                assetBalances[assetId] = (assetBalances[assetId] || 0) + coinAmtBought; 
                
                const sourceDisplayAddress = `${PURCHASE_SOURCE_ADDRESS.substring(0,7)}...${PURCHASE_SOURCE_ADDRESS.substring(PURCHASE_SOURCE_ADDRESS.length - 6)}`;
                addTransactionToLog("Received", assetId, coinAmtBought, `From: ${sourceDisplayAddress}`); 
                
                updateTotalBalanceUI();
                closeProcessingModal(); 
                navigateTo('screen-home'); 
            }, 240000); 
        }; 
    }
    
    const sellMaxButton = document.getElementById('sellMaxButton');
    if (sellMaxButton) {
        sellMaxButton.onclick = () => {
            const sellScreenData = document.getElementById('screen-sell-amount');
            const amountInputEl = document.getElementById('sell-amount-input-value');
            const assetId = sellScreenData.dataset.currentAssetId;
            const balance = parseFloat(sellScreenData.dataset.currentCoinBalance) || 0;
            if (assetId && balance > 0) {
                const coinName = assetId.split('_')[0].toUpperCase();
                const coinDec = (coinName === 'ETH' || coinName === 'BNB' || coinName === 'TRX' ? 4 : 2);
                amountInputEl.value = balance.toFixed(coinDec);
                const event = new Event('input', { bubbles: true, cancelable: true });
                amountInputEl.dispatchEvent(event); 
            }
        };
    }

    const previewSellButton = document.getElementById('previewSellButton');
    if (previewSellButton) {
        previewSellButton.onclick = () => {
            if (previewSellButton.classList.contains('disabled-state') || previewSellButton.disabled) return;
            const sellScreenData = document.getElementById('screen-sell-amount');
            const assetId = sellScreenData.dataset.currentAssetId;
            const coinAmountToSell = parseFloat(document.getElementById('sell-amount-input-value').value);
            const price = parseFloat(sellScreenData.dataset.currentCoinPrice);
            const coinName = assetId.split('_')[0].toUpperCase();
            const networkName = sellScreenData.dataset.currentNetworkName || 'Network';

            if (!assetId || isNaN(coinAmountToSell) || coinAmountToSell <= 0 || isNaN(price) || price <= 0) {
                alert("Invalid amount or asset for selling.");
                return;
            }
            navigateTo('screen-sell-confirmation', { assetId, coinAmountToSell, coinName, networkName, price });
        };
    }
    
    document.querySelectorAll('img').forEach(img => { img.onerror = function() { this.style.backgroundColor = '#f0f0f0'; this.style.border = '1px dashed #ccc'; this.alt = `(Image load failed: ${this.src})`; console.warn(`Failed to load image: ${this.src}`); }; if (!img.alt) { img.alt = "App icon or image"; } });
});