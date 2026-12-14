import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./App.css";

function Resell() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    title: "",
    description: "",
    category: "",
    size: "",
    condition: "",
    price: ""
  });

  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    });
  };

  const handleImage = (e) => {
    const file = e.target.files[0];

    if (!file) return;

    setError("");

    if (!file.type.startsWith("image/")) {
      setError("Please select an image file.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Image size must be below 5 MB.");
      return;
    }

    setImage(file);

    const reader = new FileReader();

    reader.onloadend = () => {
      setPreview(reader.result);
    };

    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const token = localStorage.getItem("token");

    if (!token) {
      navigate("/login");
      return;
    }

    setError("");

    if (!form.title.trim() || !form.description.trim()) {
      setError("Please enter a title and description.");
      return;
    }

    if (!image) {
      setError("Please upload a clothing image.");
      return;
    }

    if (
      !Number.isFinite(Number(form.price)) ||
      Number(form.price) < 1
    ) {
      setError("Selling price must be at least ₹1.");
      return;
    }

    setLoading(true);

    try {
      // Upload image to Cloudinary

      const imageData = new FormData();

      imageData.append("image", image);

      const uploadResponse = await fetch(
        "http://localhost:5000/api/upload",
        {
          method: "POST",
          body: imageData
        }
      );

      const uploadResult = await uploadResponse.json();

      if (!uploadResponse.ok) {
        throw new Error(
          uploadResult.message || "Image upload failed."
        );
      }

      const imageUrl =
        uploadResult.imageUrl ||
        uploadResult.url ||
        uploadResult.secure_url;

      if (!imageUrl) {
        throw new Error("Image URL was not returned.");
      }

      // Create Resell listing

      const response = await fetch(
        "http://localhost:5000/api/clothes",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            ...form,
            title: form.title.trim(),
            description: form.description.trim(),
            price: Number(form.price),
            listingType: "Resell",
            imageUrl
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to create listing."
        );
      }

      alert("Clothing listed for sale successfully!");

      navigate("/browse");

    } catch (err) {
      setError(err.message);

    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="rent-page resell-page">

      {/* NAVBAR */}

      <nav className="rent-nav">

        <Link to="/" className="donate-logo">
          FABRIC<span>LOOP.</span>
        </Link>

        <div className="rent-nav-links">
          <Link to="/">Home</Link>
          <Link to="/browse">Explore ↗</Link>
        </div>

      </nav>

      {/* HEADING */}

      <section className="rent-heading">

        <span>04 / RESELL YOUR CLOTHES</span>

        <h1>
          OLD CLOTHES.
          <br />
          <em>NEW VALUE.</em>
        </h1>

        <p>
          Give your unused clothes a second life
          while earning something in return.
        </p>

      </section>

      <div className="rent-layout">

        {/* LISTING FORM */}

        <form
          className="rent-form"
          onSubmit={handleSubmit}
        >

          <h2>List your clothing</h2>

          <div className="rent-fields">

            <label>Clothing Title</label>

            <input
              type="text"
              name="title"
              placeholder="e.g. Classic Denim Jacket"
              value={form.title}
              onChange={handleChange}
              required
            />

            <label>Description</label>

            <textarea
              name="description"
              placeholder="Describe your clothing and its condition..."
              value={form.description}
              onChange={handleChange}
              rows={4}
              required
            />

            <label>Category</label>

            <select
              name="category"
              value={form.category}
              onChange={handleChange}
              required
            >
              <option value="">Select category</option>
              <option value="Men">Men</option>
              <option value="Women">Women</option>
              <option value="Kids">Kids</option>
              <option value="Unisex">Unisex</option>
            </select>

            <label>Size</label>

            <select
              name="size"
              value={form.size}
              onChange={handleChange}
              required
            >
              <option value="">Select size</option>
              <option value="XS">XS</option>
              <option value="S">S</option>
              <option value="M">M</option>
              <option value="L">L</option>
              <option value="XL">XL</option>
              <option value="XXL">XXL</option>
              <option value="Free Size">Free Size</option>
            </select>

            <label>Condition</label>

            <select
              name="condition"
              value={form.condition}
              onChange={handleChange}
              required
            >
              <option value="">Select condition</option>
              <option value="New">New</option>
              <option value="Like New">Like New</option>
              <option value="Good">Good</option>
              <option value="Fair">Fair</option>
            </select>

            <label>Selling Price (₹)</label>

            <input
              type="number"
              name="price"
              placeholder="e.g. 500"
              min="1"
              step="1"
              value={form.price}
              onChange={handleChange}
              required
            />

            <label>Upload Clothing Image</label>

            <input
              type="file"
              accept="image/*"
              onChange={handleImage}
              required
            />

          </div>

          <div className="rent-note">
            <strong>How reselling works</strong>

            <p>
              Buyers send purchase requests for your clothing.
              You can accept or decline a request and arrange
              a convenient handover.
            </p>

            <p>
              Payment takes place directly between you
              and the buyer.
            </p>
          </div>

          {error && (
            <p className="rent-error">{error}</p>
          )}

          <button
            type="submit"
            className="rent-submit"
            disabled={loading}
          >
            {loading
              ? "Creating listing..."
              : "List Clothing for Sale ↗"}
          </button>

        </form>

        {/* LIVE PREVIEW */}

        <aside className="rent-preview">

          <h2>Listing Preview</h2>

          {preview ? (
            <img
              src={preview}
              alt="Clothing preview"
            />
          ) : (
            <div className="rent-placeholder">
              <span>♻</span>
              <p>Your clothing image appears here.</p>
            </div>
          )}

          <div className="resell-preview-tag">
            FOR SALE
          </div>

          <h3>
            {form.title || "Your clothing title"}
          </h3>

          <p>
            {form.description ||
              "Your clothing description will appear here."}
          </p>

          <p>
            {form.category || "Category"} ·{" "}
            {form.size || "Size"} ·{" "}
            {form.condition || "Condition"}
          </p>

          <div className="resell-preview-price">

            <span>Selling Price</span>

            <h2>
              ₹{Number(form.price || 0).toLocaleString("en-IN")}
            </h2>

          </div>

          <div className="rent-note">
            <p>
              Give clothes a second chance,
              not a place in the landfill.
            </p>
          </div>

        </aside>

      </div>

      <footer className="rent-footer">
        © 2026 Fabric Loop · Built for a circular future.
      </footer>

    </main>
  );
}

export default Resell;