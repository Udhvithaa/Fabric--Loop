
import { useState } from "react";
import { Link } from "react-router-dom";
import "./App.css";

function Swap() {
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    category: "",
    size: "",
    condition: "",
  });

  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleImageChange = (e) => {
    const selectedImage = e.target.files[0];

    if (!selectedImage) return;

    if (!selectedImage.type.startsWith("image/")) {
      setMessage("Please select a valid image file.");
      return;
    }

    setImage(selectedImage);
    setPreview(URL.createObjectURL(selectedImage));
    setMessage("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      // Check login token
      const token = localStorage.getItem("token");

      if (!token) {
        throw new Error("Please log in before submitting a swap listing.");
      }

      let imageUrl = "";

      // Step 1: Upload image to Cloudinary
      if (image) {
        const imageData = new FormData();
        imageData.append("image", image);

        const uploadResponse = await fetch(
          "http://localhost:5000/api/upload",
          {
            method: "POST",
            body: imageData,
          }
        );

        const uploadResult = await uploadResponse.json();

        if (!uploadResponse.ok) {
          throw new Error(
            uploadResult.message || "Image upload failed."
          );
        }

        imageUrl = uploadResult.imageUrl;
      }

      // Step 2: Save swap listing to MongoDB
      const response = await fetch(
        "http://localhost:5000/api/clothes",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            ...formData,
            imageUrl,
            listingType: "Swap",
            price: 0,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Could not submit your swap listing."
        );
      }

      setMessage("Your swap listing has been submitted successfully!");

      setFormData({
        title: "",
        description: "",
        category: "",
        size: "",
        condition: "",
      });

      setImage(null);
      setPreview("");

      const fileInput = document.getElementById("swap-image");
      if (fileInput) fileInput.value = "";

    } catch (error) {
      setMessage(
        error.message || "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="donate-page">
      {/* NAVBAR */}
      <nav className="donate-nav">
        <Link to="/" className="donate-logo">
          FABRIC<span>LOOP.</span>
        </Link>

        <Link to="/" className="donate-back">
          ← Back to Home
        </Link>
      </nav>

      <section className="donate-layout">
        {/* INTRODUCTION */}
        <div className="donate-intro">
          <span className="donate-tag">GIVE. EXCHANGE. REPEAT.</span>

          <h1>
            YOUR OLD
            <br />
            CLOTHES CAN
            <br />
            <span>FIND A NEW HOME.</span>
          </h1>

          <p>
            Ready for something new? List clothes you would like
            to exchange and discover something special from someone else.
          </p>

          <div className="donate-note">
            <span>01</span>
            <div>
              <strong>List your clothing</strong>
              <p>Tell us about the item you want to exchange.</p>
            </div>
          </div>

          <div className="donate-note">
            <span>02</span>
            <div>
              <strong>Upload a photo</strong>
              <p>Show others what you have available for swapping.</p>
            </div>
          </div>

          <div className="donate-note">
            <span>03</span>
            <div>
              <strong>Discover new pieces</strong>
              <p>Other users can explore your swap listing.</p>
            </div>
          </div>
        </div>

        {/* SWAP FORM */}
        <div className="donate-form-card">
          <div className="donate-form-heading">
            <div>
              <span className="form-eyebrow">START EXCHANGING</span>
              <h2>List a swap</h2>
            </div>

            <span className="form-star">↔</span>
          </div>

          <p className="form-description">
            Add the details of the clothing you want to exchange.
          </p>

          <form onSubmit={handleSubmit}>
            <div className="form-field">
              <label htmlFor="title">Clothing name *</label>

              <input
                id="title"
                name="title"
                value={formData.title}
                onChange={handleChange}
                placeholder="e.g. Blue denim jacket"
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="description">Description *</label>

              <textarea
                id="description"
                name="description"
                value={formData.description}
                onChange={handleChange}
                placeholder="Describe the item you want to exchange..."
                rows="4"
                required
              />
            </div>

            <div className="form-row">
              <div className="form-field">
                <label htmlFor="category">Category *</label>

                <select
                  id="category"
                  name="category"
                  value={formData.category}
                  onChange={handleChange}
                  required
                >
                  <option value="">Choose category</option>
                  <option value="Tops">Tops</option>
                  <option value="Shirts">Shirts</option>
                  <option value="T-shirts">T-shirts</option>
                  <option value="Jackets">Jackets</option>
                  <option value="Jeans">Jeans</option>
                  <option value="Dresses">Dresses</option>
                  <option value="Ethnic Wear">Ethnic Wear</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div className="form-field">
                <label htmlFor="size">Size *</label>

                <select
                  id="size"
                  name="size"
                  value={formData.size}
                  onChange={handleChange}
                  required
                >
                  <option value="">Choose size</option>
                  <option value="XS">XS</option>
                  <option value="S">S</option>
                  <option value="M">M</option>
                  <option value="L">L</option>
                  <option value="XL">XL</option>
                  <option value="XXL">XXL</option>
                  <option value="Free Size">Free Size</option>
                </select>
              </div>
            </div>

            <div className="form-field">
              <label htmlFor="condition">Condition *</label>

              <select
                id="condition"
                name="condition"
                value={formData.condition}
                onChange={handleChange}
                required
              >
                <option value="">Choose condition</option>
                <option value="New">New</option>
                <option value="Like New">Like New</option>
                <option value="Good">Good</option>
                <option value="Fair">Fair</option>
              </select>
            </div>

            <div className="form-field">
              <label htmlFor="swap-image">Upload clothing image</label>

              <input
                id="swap-image"
                name="image"
                type="file"
                accept="image/*"
                onChange={handleImageChange}
              />

              <small>
                Select a photo of the clothing you want to exchange.
              </small>
            </div>

            {preview && (
              <div className="donate-preview">
                <p>Image preview</p>

                <img
                  src={preview}
                  alt="Swap clothing preview"
                  style={{
                    display: "block",
                    maxWidth: "100%",
                    maxHeight: "220px",
                    objectFit: "contain",
                    borderRadius: "10px",
                  }}
                />
              </div>
            )}

            <button
              type="submit"
              className="donate-submit"
              disabled={loading}
            >
              {loading ? "Uploading and submitting..." : "Submit Swap ↗"}
            </button>

            {message && (
              <p
                className={`donate-message ${
                  message.startsWith("Your swap listing")
                    ? "success"
                    : "error"
                }`}
                role="status"
              >
                {message}
              </p>
            )}
          </form>

          <p className="donate-required">* Required fields</p>
        </div>
      </section>

      <footer className="donate-footer">
        LESS WASTE. MORE LOVE. <span>FABRIC LOOP © 2026</span>
      </footer>
    </main>
  );
}

export default Swap;
