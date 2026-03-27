// ==UserScript==
// @name         AUTO CLICK FULL - FIXED OPEN TAB
// @namespace    http://tampermonkey.net/
// @version      25.0
// @description  Auto click Thực Hiện + STEP + Xác nhận (đã xóa chức năng mở tab uptolink)
// @author       You
// @match        *://*/*
// @grant        none
// @run-at       document-end
// ==/UserScript==

(function() {
    'use strict';

    // ==========================================
    // KIỂM TRA TAB ĐANG ACTIVE
    // ==========================================
    
    let isTabActive = true;
    
    // Lắng nghe sự kiện focus/blur của tab
    window.addEventListener('focus', function() {
        isTabActive = true;
        console.log('Tab đang active - Script sẽ chạy');
        // Kích hoạt ngay khi tab được focus
        setTimeout(mainProcess, 500);
    });
    
    window.addEventListener('blur', function() {
        isTabActive = false;
        console.log('Tab không active - Tạm dừng script');
    });
    
    // ==========================================
    // TẮT CONSOLE LOG (GIỮ LẠI ĐỂ DEBUG CÓ THỂ BẬT LẠI)
    // ==========================================
    
    // Để debug, comment dòng dưới và bỏ comment console.log
    // console.log = function() {};
    // console.info = function() {};
    // console.warn = function() {};
    // console.error = function() {};
    
    // Xóa dấu hiệu tự động hóa
    try {
        Object.defineProperty(navigator, 'webdriver', { get: () => false });
        delete window.__Tampermonkey;
        delete window.__tampermonkey;
    } catch(e) {}
    
    // ==========================================
    // CẤU HÌNH
    // ==========================================
    
    const stepButtonTexts = [
        'LẤY MÃ STEP 1',
        'LẤY MÃ STEP 2',
        'LẤY MÃ STEP 3',
        'NHẤN ĐỂ TIẾP TỤC',
        'NHẤN ĐẾ TIẾP TỤC'
    ];
    
    const notificationTexts = [
        'NHẤN LINK BẤT KỲ ĐẾ TIẾP TỤC',
        'NHẤN LINK BẤT KỲ ĐỂ TIẾP TỤC'
    ];
    
    let isProcessing = false;
    let lastThucHienClickTime = 0; // Lưu thời gian click cuối cùng của nút Thực Hiện
    let isThucHienClicking = false; // Đang trong quá trình click
    const THUC_HIEN_COOLDOWN = 5000; // 5 giây cooldown
    
    // ==========================================
    // HÀM TÌM NÚT THỰC HIỆN
    // ==========================================
    
    function findThucHienButton() {
        // Tìm card có chứa Uptolink
        const cards = document.querySelectorAll('.group.relative.overflow-hidden.rounded-2xl');
        
        for (let card of cards) {
            const cardText = (card.textContent || '').toLowerCase();
            if (cardText.includes('uptolink')) {
                const button = card.querySelector('button.btn-thuchien-gradient, button');
                if (button) {
                    const buttonText = (button.textContent || '').trim();
                    if (buttonText.includes('Thực Hiện') || buttonText.includes('Thực hiện')) {
                        return button;
                    }
                }
            }
        }
        
        // Fallback
        const buttons = document.querySelectorAll('button.btn-thuchien-gradient');
        for (let btn of buttons) {
            let parent = btn.parentElement;
            while (parent) {
                const parentText = (parent.textContent || '').toLowerCase();
                if (parentText.includes('uptolink')) {
                    return btn;
                }
                parent = parent.parentElement;
            }
        }
        
        return null;
    }
    
    // ==========================================
    // HÀM CLICK NÚT THỰC HIỆN (CÓ COOLDOWN VÀ DELAY)
    // ==========================================
    
    async function clickThucHienButton(button) {
        // Kiểm tra nếu đang trong quá trình click
        if (isThucHienClicking) {
            console.log('Đang trong quá trình click nút Thực Hiện, bỏ qua');
            return false;
        }
        
        const now = Date.now();
        
        // Kiểm tra cooldown
        if (now - lastThucHienClickTime < THUC_HIEN_COOLDOWN) {
            const remainingTime = Math.ceil((THUC_HIEN_COOLDOWN - (now - lastThucHienClickTime)) / 1000);
            console.log(`Nút Thực Hiện đang trong thời gian chờ (${remainingTime}s), bỏ qua click`);
            return false;
        }
        
        isThucHienClicking = true;
        
        return new Promise((resolve) => {
            // Cuộn đến nút
            button.scrollIntoView({ behavior: 'smooth', block: 'center' });
            
            // Delay 1 giây trước khi click để tránh click quá nhanh
            setTimeout(() => {
                // Kiểm tra lại nút vẫn còn tồn tại và không bị disabled
                if (!button.isConnected) {
                    console.log('Nút Thực Hiện đã bị xóa khỏi DOM, bỏ qua click');
                    isThucHienClicking = false;
                    resolve(false);
                    return;
                }
                
                // Kiểm tra nút có bị disabled không
                if (button.disabled || button.hasAttribute('disabled')) {
                    console.log('Nút Thực Hiện đang bị disabled, bỏ qua click');
                    isThucHienClicking = false;
                    resolve(false);
                    return;
                }
                
                const clickEvent = new MouseEvent('click', {
                    view: window,
                    bubbles: true,
                    cancelable: true
                });
                button.dispatchEvent(clickEvent);
                
                if (typeof button.click === 'function') {
                    button.click();
                }
                
                // Cập nhật thời gian click cuối cùng
                lastThucHienClickTime = Date.now();
                console.log('✅ Đã click nút Thực Hiện (sẽ chờ 5s mới được click lại)');
                
                // Thêm delay nhỏ để tránh click nhiều lần
                setTimeout(() => {
                    isThucHienClicking = false;
                    resolve(true);
                }, 500);
            }, 1000); // Delay 1 giây trước khi click
        });
    }
    
    // ==========================================
    // XỬ LÝ THỰC HIỆN - CHỈ CLICK KHÔNG MỞ TAB
    // ==========================================
    
    async function processThucHien() {
        const thucHienButton = findThucHienButton();
        if (!thucHienButton) return false;
        
        // Chỉ click nút Thực Hiện, không tìm URL và mở tab
        const clicked = await clickThucHienButton(thucHienButton);
        
        return clicked;
    }
    
    // ==========================================
    // HÀM TÌM VÀ CLICK STEP
    // ==========================================
    
    function findCountdownButton() {
        const spans = document.querySelectorAll('span.countdown');
        for (let span of spans) {
            const text = (span.textContent || '').trim().toUpperCase();
            for (let btnText of stepButtonTexts) {
                if (text.includes(btnText.toUpperCase())) {
                    return span;
                }
            }
        }
        return null;
    }
    
    async function clickStepButton(button) {
        return new Promise((resolve) => {
            button.scrollIntoView({ behavior: 'smooth', block: 'center' });
            
            setTimeout(() => {
                const clickEvent = new MouseEvent('click', {
                    view: window,
                    bubbles: true,
                    cancelable: true
                });
                button.dispatchEvent(clickEvent);
                
                if (typeof button.click === 'function') {
                    button.click();
                }
                
                console.log('Đã click nút:', button.textContent.trim());
                resolve(true);
            }, 500);
        });
    }
    
    // ==========================================
    // KIỂM TRA THÔNG BÁO
    // ==========================================
    
    function checkForNotification() {
        const spans = document.querySelectorAll('span.countdown');
        for (let span of spans) {
            const text = (span.textContent || '').trim().toUpperCase();
            for (let notiText of notificationTexts) {
                if (text.includes(notiText.toUpperCase())) {
                    return true;
                }
            }
        }
        return false;
    }
    
    function goToHomePage() {
        // Lấy domain hiện tại (ví dụ: https://abc.com)
        const currentDomain = window.location.protocol + '//' + window.location.hostname;
        console.log('Chuyển hướng về trang chủ:', currentDomain);
        
        setTimeout(() => {
            window.location.href = currentDomain;
        }, 1000);
        
        return true;
    }
    
    // ==========================================
    // TÍNH NĂNG: AUTO CLICK NÚT XÁC NHẬN TRÊN MONEYTASK.TOP
    // ==========================================
    
    function isMoneytaskFinishPage() {
        const url = window.location.href;
        return url.includes('moneytask.top/finish') && url.includes('?code=') && url.includes('?qq=earn');
    }
    
    function findConfirmButton() {
        // Tìm nút có text "Xác nhận" và type="submit"
        const buttons = document.querySelectorAll('button[type="submit"]');
        for (let button of buttons) {
            const buttonText = (button.textContent || '').trim();
            if (buttonText === 'Xác nhận') {
                return button;
            }
        }
        
        // Fallback: tìm theo text "Xác nhận"
        const allButtons = document.querySelectorAll('button');
        for (let button of allButtons) {
            const buttonText = (button.textContent || '').trim();
            if (buttonText === 'Xác nhận') {
                return button;
            }
        }
        
        return null;
    }
    
    async function clickConfirmButton(button) {
        return new Promise((resolve) => {
            button.scrollIntoView({ behavior: 'smooth', block: 'center' });
            
            setTimeout(() => {
                const clickEvent = new MouseEvent('click', {
                    view: window,
                    bubbles: true,
                    cancelable: true
                });
                button.dispatchEvent(clickEvent);
                
                if (typeof button.click === 'function') {
                    button.click();
                }
                
                console.log('Đã click nút Xác nhận trên moneytask.top');
                resolve(true);
            }, 500);
        });
    }
    
    async function processMoneytaskConfirm() {
        // Chỉ xử lý nếu đang ở trang moneytask.top/finish
        if (!isMoneytaskFinishPage()) {
            return false;
        }
        
        console.log('Phát hiện trang moneytask.top/finish, đang tìm nút Xác nhận...');
        
        const confirmButton = findConfirmButton();
        if (confirmButton) {
            // Kiểm tra nút có bị disabled không
            const isDisabled = confirmButton.disabled || confirmButton.hasAttribute('disabled');
            
            if (!isDisabled) {
                console.log('Tìm thấy nút Xác nhận và đang hoạt động, tiến hành click');
                await clickConfirmButton(confirmButton);
                return true;
            } else {
                console.log('Nút Xác nhận đang bị disabled, chờ kích hoạt...');
                
                // Chờ nút được kích hoạt (nếu cần)
                return new Promise((resolve) => {
                    let timeoutId = setTimeout(() => {
                        if (observer) observer.disconnect();
                        console.log('Hết thời gian chờ, nút Xác nhận vẫn bị disabled');
                        resolve(false);
                    }, 10000);
                    
                    const observer = new MutationObserver(() => {
                        const button = findConfirmButton();
                        if (button && (!button.disabled && !button.hasAttribute('disabled'))) {
                            console.log('Nút Xác nhận đã được kích hoạt');
                            clearTimeout(timeoutId);
                            observer.disconnect();
                            clickConfirmButton(button).then(() => resolve(true));
                        }
                    });
                    
                    observer.observe(document.body, {
                        childList: true,
                        subtree: true,
                        attributes: true,
                        attributeFilter: ['disabled', 'class']
                    });
                });
            }
        } else {
            console.log('Không tìm thấy nút Xác nhận trên trang này');
            return false;
        }
    }
    
    // ==========================================
    // XỬ LÝ CHÍNH (CHỈ CHẠY KHI TAB ACTIVE)
    // ==========================================
    
    async function mainProcess() {
        // Chỉ xử lý nếu tab đang active
        if (!isTabActive) {
            console.log('Tab không active, bỏ qua xử lý');
            return;
        }
        
        if (isProcessing) return;
        isProcessing = true;
        
        try {
            // 1. Kiểm tra thông báo chuyển trang - Chuyển về trang chủ của domain
            if (checkForNotification()) {
                goToHomePage();
                isProcessing = false;
                return;
            }
            
            // 2. Xử lý nút Thực Hiện (chỉ click, không mở tab, có cooldown 5s và delay 1s)
            await processThucHien();
            
            // 3. Xử lý nút Xác nhận trên moneytask.top
            await processMoneytaskConfirm();
            
            // 4. Xử lý STEP (LẤY MÃ STEP 1,2,3, NHẤN ĐỂ TIẾP TỤC)
            const stepButton = findCountdownButton();
            if (stepButton) {
                await clickStepButton(stepButton);
            }
            
        } catch(e) {
            console.error('Lỗi mainProcess:', e);
        }
        
        isProcessing = false;
    }
    
    // ==========================================
    // KHỞI ĐỘNG
    // ==========================================
    
    console.log('Script đã khởi động - Đang chạy trên:', window.location.hostname);
    console.log('Script sẽ chỉ chạy khi tab đang được active/focus');
    console.log('Chức năng: Auto click Thực Hiện (cooldown 5s + delay 1s), STEP, Xác nhận, và chuyển hướng trang chủ');
    
    setTimeout(mainProcess, 2000);
    setInterval(mainProcess, 5000);
    
    const observer = new MutationObserver(() => {
        setTimeout(mainProcess, 500);
    });
    
    observer.observe(document.body, {
        childList: true,
        subtree: true
    });
    
})();