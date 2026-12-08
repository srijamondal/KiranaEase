
let products = JSON.parse(
    localStorage.getItem("kiranaProducts") || "[]"
);

const main = document.getElementById("main-content");

function saveProducts() {
    localStorage.setItem(
        "kiranaProducts",
        JSON.stringify(products)
    );
}

function showProducts() {
    main.innerHTML = `
        <div class="product-header">
            <div>
                <h1>Products Management</h1>
                <p>Manage your store products and prices.</p>
            </div>
            <button class="add-btn" onclick="showForm()">
                + Add Product
            </button>
        </div>

        <input
            class="search-box"
            id="searchProduct"
            placeholder="Search products..."
        >

        <div id="formArea"></div>

        <div style="overflow-x:auto; margin-top:20px;">
            <table class="product-table">
                <thead>
                    <tr>
                        <th>Product</th>
                        <th>Category</th>
                        <th>Price</th>
                        <th>Stock</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody id="productList"></tbody>
            </table>
        </div>
    `;

    renderProducts();

    document.getElementById("searchProduct")
        .addEventListener("input", renderProducts);
}

function showForm(index = -1) {
    const p = index >= 0 ? products[index] : {
        name: "",
        category: "",
        price: "",
        stock: ""
    };

    document.getElementById("formArea").innerHTML = `
        <form class="product-form" id="productForm">
            <input id="pname" placeholder="Product Name"
                value="${escapeHTML(p.name)}" required>

            <select id="pcategory" required>
                <option value="">Select Category</option>
                ${["Grains","Pulses","Oil","Snacks","Dairy","Other"]
                .map(c => `<option value="${c}"
                ${p.category === c ? "selected" : ""}>${c}</option>`)
                .join("")}
            </select>

            <input id="pprice" type="number" min="0.01"
                step="0.01" placeholder="Price (₹)"
                value="${p.price}" required>

            <input id="pstock" type="number" min="0"
                step="1" placeholder="Stock Quantity"
                value="${p.stock}" required>

            <button class="add-btn" type="submit">
                ${index >= 0 ? "Update Product" : "Save Product"}
            </button>
        </form>
    `;

    document.getElementById("productForm")
        .addEventListener("submit", function(e) {
            e.preventDefault();

            const product = {
                name: document.getElementById("pname").value.trim(),
                category: document.getElementById("pcategory").value,
                price: Number(document.getElementById("pprice").value),
                stock: Number(document.getElementById("pstock").value)
            };

            if (!product.name || product.price <= 0 ||
                product.stock < 0) return;

            if (index >= 0) {
                products[index] = product;
            } else {
                products.push(product);
            }

            saveProducts();
            showProducts();
        });
}

function renderProducts() {
    const search = document.getElementById("searchProduct")
        .value.toLowerCase();

    const filtered = products
        .map((p, index) => ({...p, index}))
        .filter(p => p.name.toLowerCase().includes(search));

    document.getElementById("productList").innerHTML =
        filtered.map(p => `
            <tr>
                <td>${escapeHTML(p.name)}</td>
                <td>${escapeHTML(p.category)}</td>
                <td>₹${p.price.toFixed(2)}</td>
                <td>${p.stock}</td>
                <td>
                    <button class="edit-btn"
                        onclick="editProduct(${p.index})">Edit</button>
                    <button class="delete-btn"
                        onclick="deleteProduct(${p.index})">Delete</button>
                </td>
            </tr>
        `).join("") || `
            <tr><td colspan="5">No products found.</td></tr>
        `;
}

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;",
        '"': "&quot;", "'": "&#39;"
    })[char]);
}

function editProduct(index) {
    showForm(index);
}

function deleteProduct(index) {
    if (confirm("Are you sure you want to delete this product?")) {
        products.splice(index, 1);
        saveProducts();
        showProducts();
    }
}

document.querySelectorAll("[data-page]").forEach(link => {
    link.addEventListener("click", function(e) {
        e.preventDefault();

        document.querySelectorAll("[data-page]")
            .forEach(a => a.classList.remove("active"));

        this.classList.add("active");

        if (this.dataset.page === "products") {
    showProducts();
} else if (this.dataset.page === "voice-order") {
    showVoiceOrder();
} else if (this.dataset.page === "dashboard") {
    location.reload();
}
    });
});

console.log("KiranaEase is running!");

let recognition;
let voiceOrder = [];

function showVoiceOrder() {
    main.innerHTML = `
        <h1>Voice Order Assistant</h1>
        <p>Listen to customers and prepare their shopping list.</p>

        <div class="voice-container">
            <div class="voice-box">
                <h2>🎙️ Smart Voice Ordering</h2>
                <p>Click the microphone and speak your shopping list.</p>

                <button class="mic-button" onclick="startListening()">
                    🎙️
                </button>

                <button class="stop-button" onclick="stopListening()">
                    ■ Stop
                </button>

                <p class="voice-status" id="voiceStatus">
                    Ready to listen
                </p>
            </div>

            <h3 style="margin-top:25px;">Customer's Speech</h3>

            <textarea
                id="voiceTranscript"
                class="transcript-box"
                placeholder="Example: Give me 1 kg dal, 5 kg rice and 2 packets Maggi."
            ></textarea>

            <h3 style="margin-top:30px;">Detected Products</h3>

            <div style="overflow-x:auto;">
                <table class="order-table">
                    <thead>
                        <tr>
                            <th>Product</th>
                            <th>Quantity</th>
                            <th>Available Stock</th>
                            <th>Status</th>
                        </tr>
                    </thead>
                    <tbody id="voiceOrderList">
                        <tr>
                            <td colspan="4">No products detected yet.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </div>
    `;

    voiceOrder = [];
}

function startListening() {
    const SpeechRecognition =
        window.SpeechRecognition ||
        window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
        alert("Speech recognition is not supported. Please use Google Chrome.");
        return;
    }

    recognition = new SpeechRecognition();
    recognition.lang = "en-IN";
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onstart = function() {
        document.getElementById("voiceStatus").textContent =
            "Listening... Speak now!";
    };

    
recognition.onresult = function(event) {
    const spokenText =
        event.results[0][0].transcript;

    document.getElementById("voiceTranscript").value =
        spokenText;

    document.getElementById("voiceStatus").textContent =
        "Speech captured! Analyzing order...";

    // Automatically analyze the spoken order
    analyzeVoiceOrder();

    document.getElementById("voiceStatus").textContent =
        "Order analyzed! Please verify the products.";
};


    recognition.onerror = function(event) {
        document.getElementById("voiceStatus").textContent =
            "Recognition error: " + event.error;
    };

    recognition.onend = function() {
        if (document.getElementById("voiceStatus")) {
            document.getElementById("voiceStatus").textContent =
                "Recording stopped. Review your transcript.";
        }
    };

    recognition.start();
}

function stopListening() {
    if (recognition) {
        recognition.stop();
    }
}


function analyzeVoiceOrder() {
    const text = document.getElementById("voiceTranscript")
        .value.toLowerCase();

    if (!text.trim()) {
        alert("Please record or enter a customer order first.");
        return;
    }

    voiceOrder = [];

    // Convert spoken number words into numbers
    const numberWords = {
        "a": 1,
        "one": 1,
        "two": 2,
        "three": 3,
        "four": 4,
        "five": 5,
        "six": 6,
        "seven": 7,
        "eight": 8,
        "nine": 9,
        "ten": 10
    };

    // Find products mentioned in the customer's sentence
    let mentions = [];

    products.forEach(product => {
        const name = product.name.toLowerCase();
        const lastWord = name.split(" ").pop();

        let match = new RegExp(
            "\\b" + name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\b"
        ).exec(text);

        if (!match) {
            match = new RegExp(
                "\\b" + lastWord.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\b"
            ).exec(text);
        }

        if (match) {
            mentions.push({
                product: product,
                start: match.index,
                end: match.index + match[0].length
            });
        }
    });

    // Process products in the order spoken
    mentions.sort((a, b) => a.start - b.start);

    const quantityPattern =
        /(one|two|three|four|five|six|seven|eight|nine|ten|a|\d+(?:\.\d+)?)\s*(kg|kgs|kilo|kilos|gram|grams|g|litre|litres|liter|liters|l|packet|packets|piece|pieces|pcs)?/i;

    mentions.forEach((mention, index) => {

        const previousEnd = index === 0
            ? 0
            : mentions[index - 1].end;

        const nextStart = index === mentions.length - 1
            ? text.length
            : mentions[index + 1].start;

        // First look for quantity before the product name
        let section = text.slice(previousEnd, mention.start);
        let quantityMatch = section.match(quantityPattern);

        // If not found, look immediately after the product name
        if (!quantityMatch) {
            section = text.slice(mention.end, nextStart);
            quantityMatch = section.match(quantityPattern);
        }

        let quantity = 1;
        let unit = "units";

        if (quantityMatch) {
            const spokenNumber = quantityMatch[1];

            quantity = numberWords[spokenNumber] ||
                Number(spokenNumber);

            unit = quantityMatch[2] || "units";
        }

        voiceOrder.push({
            name: mention.product.name,
            quantity: quantity,
            unit: unit,
            stock: Number(mention.product.stock)
        });
    });

    renderVoiceOrder();
}

function renderVoiceOrder() {
    const list = document.getElementById("voiceOrderList");

    if (!voiceOrder.length) {
        list.innerHTML = `
            <tr>
                <td colspan="4">
                    No matching products found. Check your product names.
                </td>
            </tr>
        `;
        return;
    }

    list.innerHTML = voiceOrder.map((item, index) => `
        <tr>
            <td>${escapeHTML(item.name)}</td>
            <td>
                <input type="number" min="0.01" step="any"
                    value="${item.quantity}"
                    onchange="updateVoiceQuantity(${index}, this.value)"
                    style="width:75px;padding:7px;">
                ${escapeHTML(item.unit)}
            </td>
            <td>${item.stock}</td>
            <td style="color:${item.quantity <= item.stock ? 'green' : 'red'}">
                ${item.quantity <= item.stock ? 'Available' : 'Insufficient stock'}
            </td>
        </tr>
    `).join("");
}

function updateVoiceQuantity(index, value) {
    const quantity = Number(value);

    if (!Number.isFinite(quantity) || quantity <= 0) {
        alert("Enter a valid quantity.");
        renderVoiceOrder();
        return;
    }

    voiceOrder[index].quantity = quantity;
    renderVoiceOrder();
}
