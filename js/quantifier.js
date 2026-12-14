const qtyValue = document.querySelector('.quantity-value');
const addBtn = document.querySelector('.add-to-cart');
const unitPrice = Number(addBtn.dataset.price);

const MIN = 1;
const MAX = 20;
let quantity = 1;

function render() {
    qtyValue.textContent = quantity;
    addBtn.textContent = `ADD TO CART [₱${unitPrice * quantity}]`;
}

document.querySelectorAll('.quantity-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        quantity = Math.min(MAX, Math.max(MIN, quantity + Number(btn.dataset.step)));
        render();
    });
});