// =============================
// KiranaEase - Main JavaScript
// =============================

// Load saved products safely.
let products = [];

try {
    const savedProducts = JSON.parse(
        localStorage.getItem("kiranaProducts") || "[]"
    );
    products = Array.isArray(savedProducts) ? savedProducts : [];
} catch (error) {
    console.error("Could not read saved products:", error);
    products = [];
}

const main = document.getElementById("main-content");

let recognition = null;
let voiceOrder = [];

function saveProducts() {
    localStorage.setItem("kiranaProducts", JSON.stringify(products));
    updateDashboard();
}

function updateDashboard() {
    const totalProductsElement = document.getElementById("totalProducts");
    const lowStockElement = document.getElementById("lowStockItems");

    if (totalProductsElement) {
        totalProductsElement.textContent = products.length;
    }

    if (lowStockElement) {
        const lowStockCount = products.filter(product =>
            Number(product.stock) <= 5
        ).length;
        lowStockElement.textContent = lowStockCount;
    }
}

updateDashboard();

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

// =============================
// Products Management
// =============================

function showProducts() {
    if (!main) return;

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
    const formArea = document.getElementById("formArea");

    if (!formArea) {
        showProducts();
        return showForm(index);
    }

    const existingProduct = index >= 0 ? products[index] : null;

    const product = existingProduct || {
        name: "",
        category: "",
        price: "",
        stock: "",
        unit: "pieces"
    };

    formArea.innerHTML = `
        <form class="product-form" id="productForm">
            <input
                id="pname"
                placeholder="Product Name"
                value="${escapeHTML(product.name)}"
                required
            >

            <select id="pcategory" required>
                <option value="">Select Category</option>
                ${["Grains", "Pulses", "Oil", "Snacks", "Dairy", "Other"]
                    .map(category => `
                        <option value="${category}"
                            ${product.category === category ? "selected" : ""}>
                            ${category}
                        </option>
                    `).join("")}
            </select>

            <input
                id="pprice"
                type="number"
                min="0.01"
                step="0.01"
                placeholder="Price (₹)"
                value="${escapeHTML(product.price)}"
                required
            >

            <input
                id="pstock"
                type="number"
                min="0"
                step="any"
                placeholder="Stock Quantity"
                value="${escapeHTML(product.stock)}"
                required
            >

            <select id="punit" required>
                ${["pieces", "packets", "kg", "grams", "litres", "ml", "bottles", "dozens"]
                    .map(unit => `
                        <option value="${unit}"
                            ${(product.unit || "pieces") === unit ? "selected" : ""}>
                            ${unit}
                        </option>
                    `).join("")}
            </select>

            <button class="add-btn" type="submit">
                ${index >= 0 ? "Update Product" : "Save Product"}
            </button>
        </form>
    `;

    document.getElementById("productForm")
        .addEventListener("submit", function(event) {
            event.preventDefault();

            const updatedProduct = {
                name: document.getElementById("pname").value.trim(),
                category: document.getElementById("pcategory").value,
                price: Number(document.getElementById("pprice").value),
                stock: Number(document.getElementById("pstock").value),
                unit: document.getElementById("punit").value
            };

            if (
                !updatedProduct.name ||
                !Number.isFinite(updatedProduct.price) ||
                updatedProduct.price <= 0 ||
                !Number.isFinite(updatedProduct.stock) ||
                updatedProduct.stock < 0
            ) {
                alert("Please enter a valid product name, price and stock.");
                return;
            }

            if (index >= 0) {
                products[index] = updatedProduct;
            } else {
                products.push(updatedProduct);
            }

            saveProducts();
            showProducts();
        });
}

function renderProducts() {
    const productList = document.getElementById("productList");
    if (!productList) return;

    const searchElement = document.getElementById("searchProduct");
    const search = searchElement
        ? searchElement.value.trim().toLowerCase()
        : "";

    const filteredProducts = products
        .map((product, index) => ({ ...product, index }))
        .filter(product =>
            String(product.name || "").toLowerCase().includes(search)
        );

    productList.innerHTML = filteredProducts.map(product => `
        <tr>
            <td>${escapeHTML(product.name)}</td>
            <td>${escapeHTML(product.category || "")}</td>
            <td>₹${Number(product.price || 0).toFixed(2)}</td>
            <td>${escapeHTML(product.stock)} ${escapeHTML(product.unit || "")}</td>
            <td>
                <button class="edit-btn"
                    onclick="editProduct(${product.index})">Edit</button>
                <button class="delete-btn"
                    onclick="deleteProduct(${product.index})">Delete</button>
            </td>
        </tr>
    `).join("") || `
        <tr><td colspan="5">No products found.</td></tr>
    `;
}

function editProduct(index) {
    if (index < 0 || index >= products.length) return;
    showForm(index);
}

function deleteProduct(index) {
    if (index < 0 || index >= products.length) return;

    if (confirm("Are you sure you want to delete this product?")) {
        products.splice(index, 1);
        saveProducts();
        showProducts();
    }
}
// =============================
// Sidebar and Dashboard Actions
// =============================

document.querySelectorAll("[data-page]").forEach(link => {
    link.addEventListener("click", function(event) {
        event.preventDefault();

        document.querySelectorAll("[data-page]")
            .forEach(item => item.classList.remove("active"));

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

// Dashboard Quick Actions
document.querySelectorAll(".action-card").forEach(card => {
    const heading = card.querySelector("h3");
    if (!heading) return;

    const actionName = heading.textContent.trim().toLowerCase();

    card.style.cursor = "pointer";

    card.addEventListener("click", () => {
        if (actionName.includes("add product")) {
            showProducts();
            showForm();
        } else if (actionName.includes("voice order")) {
            showVoiceOrder();
        } else if (actionName.includes("create bill")) {
            alert("Billing / POS is not connected yet.");
        } else if (actionName.includes("customer")) {
            alert("Customers & Khata is not connected yet.");
        }
    });
});

console.log("KiranaEase is running!");

// =============================
// Voice Order Assistant
// =============================

function showVoiceOrder() {
    if (!main) return;

    main.innerHTML = `
        <h1>Voice Order Assistant</h1>
        <p>Listen to customers and prepare their shopping list.</p>

        <div class="voice-container">
            <div class="voice-box">
                <h2>🎙️ Smart Voice Ordering</h2>
                <p>Click the microphone and speak your shopping list.</p>

                <label for="voiceLanguage">Select Language:</label>

                <select id="voiceLanguage">
                    <option value="en-IN">English</option>
                    <option value="hi-IN">Hindi</option>
                    <option value="kn-IN">Kannada</option>
                    <option value="bn-IN">Bengali</option>
                    <option value="ta-IN">Tamil</option>
                    <option value="te-IN">Telugu</option>
                    <option value="ml-IN">Malayalam</option>
                </select>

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

            <button class="analyze-button" onclick="analyzeVoiceOrder()">
                Analyze Order
            </button>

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
        alert("Speech recognition is not supported in this browser. Try Google Chrome.");
        return;
    }

    const languageElement = document.getElementById("voiceLanguage");
    const statusElement = document.getElementById("voiceStatus");

    if (!languageElement || !statusElement) return;

    recognition = new SpeechRecognition();
    recognition.lang = languageElement.value;
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onstart = function() {
        statusElement.textContent = "Listening... Speak now!";
    };

    recognition.onresult = function(event) {
        const spokenText = event.results[0][0].transcript;

        const transcriptElement =
            document.getElementById("voiceTranscript");

        if (transcriptElement) {
            transcriptElement.value = spokenText;
            analyzeVoiceOrder();
        }
    };

    recognition.onerror = function(event) {
        const currentStatus = document.getElementById("voiceStatus");

        if (currentStatus) {
            currentStatus.textContent =
                "Recognition error: " + event.error;
        }
    };

    recognition.onend = function() {
        const currentStatus = document.getElementById("voiceStatus");

        if (
            currentStatus &&
            currentStatus.textContent.startsWith("Listening")
        ) {
            currentStatus.textContent =
                "Recording stopped. Review your transcript.";
        }
    };

    try {
        recognition.start();
    } catch (error) {
        statusElement.textContent =
            "Could not start microphone: " + error.message;
    }
}

function stopListening() {
    if (recognition) {
        recognition.stop();
    }
}
// =============================
// Voice Order Analysis
// =============================

function analyzeVoiceOrder() {
    const transcriptElement =
        document.getElementById("voiceTranscript");

    if (!transcriptElement) return;

    const text = transcriptElement.value.toLowerCase().trim();

    if (!text) {
        alert("Please record or enter a customer order first.");
        return;
    }

    voiceOrder = [];

    // English and Hindi product aliases
    const productAliases = {
        "maggi": ["maggi", "मैगी"],
        "rice": ["rice", "चावल"],

        "toor dal": [
            "toor dal",
            "tur dal",
            "तूर की दाल",
            "तूर दाल",
            "अरहर दाल"
        ],

        "sunflower oil": [
            "sunflower oil",
            "sunflower",
            "सूरजमुखी का तेल",
            "सूरजमुखी तेल"
        ]
    };

    // English and Hindi number words
    const numberWords = {
        "a": 1,
        "an": 1,
        "one": 1,
        "two": 2,
        "three": 3,
        "four": 4,
        "five": 5,
        "six": 6,
        "seven": 7,
        "eight": 8,
        "nine": 9,
        "ten": 10,

        "एक": 1,
        "दो": 2,
        "तीन": 3,
        "चार": 4,
        "पांच": 5,
        "पाँच": 5,
        "छह": 6,
        "सात": 7,
        "आठ": 8,
        "नौ": 9,
        "दस": 10
    };

    const unitMap = {
        "kilogram": "kg",
        "kilograms": "kg",
        "kilo": "kg",
        "kilos": "kg",
        "kgs": "kg",
        "kg": "kg",
        "किलो": "kg",

        "gram": "grams",
        "grams": "grams",
        "g": "grams",
        "ग्राम": "grams",

        "litre": "litres",
        "litres": "litres",
        "liter": "litres",
        "liters": "litres",
        "l": "litres",
        "लीटर": "litres",

        "packet": "packets",
        "packets": "packets",
        "पैकेट": "packets",

        "piece": "pieces",
        "pieces": "pieces",
        "pcs": "pieces",
        "पीस": "pieces"
    };

    const mentions = [];

    // Find saved product names and supported aliases.
    products.forEach(product => {
        const savedName =
            String(product.name || "").toLowerCase().trim();

        if (!savedName) return;

        const aliases = [...new Set([
            savedName,
            ...(productAliases[savedName] || [])
        ])].sort((a, b) => b.length - a.length);

        aliases.forEach(alias => {
            let searchFrom = 0;

            while (searchFrom < text.length) {
                const position =
                    text.indexOf(alias.toLowerCase(), searchFrom);

                if (position === -1) break;

                mentions.push({
                    product: product,
                    start: position,
                    end: position + alias.length
                });

                searchFrom = position + alias.length;
            }
        });
    });

    // Prefer longer matches and avoid overlapping matches.
    mentions.sort((a, b) =>
        a.start - b.start ||
        (b.end - b.start) - (a.end - a.start)
    );

    const uniqueMentions = [];

    mentions.forEach(mention => {
        const overlaps = uniqueMentions.some(existing =>
            mention.start < existing.end &&
            mention.end > existing.start
        );

        if (!overlaps) {
            uniqueMentions.push(mention);
        }
    });

    // Read the quantity immediately before each product.
    uniqueMentions.forEach((mention, index) => {
        const previousEnd = index === 0
            ? 0
            : uniqueMentions[index - 1].end;

        const precedingText =
            text.slice(previousEnd, mention.start);

        const quantityMatches = [
            ...precedingText.matchAll(
                /(\d+(?:\.\d+)?|one|two|three|four|five|six|seven|eight|nine|ten|a|an|एक|दो|तीन|चार|पांच|पाँच|छह|सात|आठ|नौ|दस)\s*(kilograms?|kilos?|kgs?|kg|किलो|grams?|g|ग्राम|litres?|liters?|l|लीटर|packets?|पैकेट|pieces?|pcs|पीस)?/gi
            )
        ];

        let quantity = 1;
        let unit = mention.product.unit || "pieces";

        if (quantityMatches.length > 0) {
            const match =
                quantityMatches[quantityMatches.length - 1];

            const spokenNumber = match[1].toLowerCase();

            quantity =
                numberWords[spokenNumber] ?? Number(spokenNumber);

            if (!Number.isFinite(quantity) || quantity <= 0) {
                quantity = 1;
            }

            if (match[2]) {
                const spokenUnit = match[2].toLowerCase();

                unit = unitMap[spokenUnit] || spokenUnit;
            }
        }

        voiceOrder.push({
            name: mention.product.name,
            quantity: quantity,
            unit: unit,
            stock: Number(mention.product.stock || 0)
        });
    });

    renderVoiceOrder();

    const statusElement =
        document.getElementById("voiceStatus");

    if (statusElement) {
        statusElement.textContent = voiceOrder.length
            ? "Order analyzed! Please verify the products."
            : "No matching products found. Check product names in your inventory.";
    }
}

// =============================
// Display Detected Products
// =============================

function renderVoiceOrder() {
    const orderList =
        document.getElementById("voiceOrderList");

    if (!orderList) return;

    if (!voiceOrder.length) {
        orderList.innerHTML = `
            <tr>
                <td colspan="4">No matching products detected.</td>
            </tr>
        `;
        return;
    }

    orderList.innerHTML = voiceOrder.map((item, index) => {
        const sufficientStock =
            item.quantity <= item.stock;

        const statusText = sufficientStock
            ? "Available"
            : "Insufficient stock";

        return `
            <tr>
                <td>${escapeHTML(item.name)}</td>

                <td>
                    <input
                        type="number"
                        min="0.01"
                        step="any"
                        value="${item.quantity}"
                        onchange="updateVoiceQuantity(${index}, this.value)"
                        style="width:75px;"
                    >
                    ${escapeHTML(item.unit)}
                </td>

                <td>${item.stock}</td>

                <td>${statusText}</td>
            </tr>
        `;
    }).join("");
}

// =============================
// Update Detected Quantity
// =============================

function updateVoiceQuantity(index, quantity) {
    const newQuantity = Number(quantity);

    if (
        index < 0 ||
        index >= voiceOrder.length ||
        !Number.isFinite(newQuantity) ||
        newQuantity <= 0
    ) {
        alert("Please enter a valid quantity.");
        renderVoiceOrder();
        return;
    }

    voiceOrder[index].quantity = newQuantity;

    renderVoiceOrder();
}