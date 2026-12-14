
import { useState } from "react";
import { Link } from "react-router-dom";
import "./App.css";

function Donate() {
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
      const token = localStorage.getItem("token");

      if (!token) {
        throw new Error("Please log in before submitting a donation.");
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

      // Step 2: Save clothing details to MongoDB
      const response = await fetch("http://localhost:5000/api/clothes", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ...formData,
          imageUrl,
          listingType: "Donate",
          price: 0,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not submit your donation.");
      }

      setMessage("Your donation has been submitted successfully!");

      setFormData({
        title: "",
        description: "",
        category: "",
        size: "",
        condition: "",
      });

      setImage(null);
      setPreview("");

      const fileInput = document.getElementById("image");
      if (fileInput) fileInput.value = "";
    } catch (error) {
      setMessage(error.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="donate-page">
      <nav className="donate-nav">
        <Link to="/" className="donate-logo">
          FABRIC<span>LOOP.</span>
        </Link>
        <Link to="/" className="donate-back">
          ← Back to Home
        </Link>
      </nav>

      <section className="donate-layout">
        <div className="donate-intro">
          <span className="donate-tag">GIVE CLOTHES A SECOND LIFE</span>
          <h1>
            YOUR OLD
            <br />
            CLOTHES CAN
            <br />
            <span>DO MORE.</span>
          </h1>
          <p>
            Make space in your wardrobe and make a difference.
            Share clothes you no longer need with someone who will love them.
          </p>

          <div className="donate-note">
            <span>01</span>
            <div>
              <strong>Fill in the details</strong>
              <p>Tell us a little about your clothing item.</p>
            </div>
          </div>

          <div className="donate-note">
            <span>02</span>
            <div>
              <strong>Submit your listing</strong>
              <p>Your item will be saved to Fabric Loop.</p>
            </div>
          </div>

          <div className="donate-note">
            <span>03</span>
            <div>
              <strong>Pass it forward</strong>
              <p>Help someone discover their next favourite piece.</p>
            </div>
          </div>
        </div>

        <div className="donate-form-card">
          <div className="donate-form-heading">
            <div>
              <span className="form-eyebrow">LET'S GET STARTED</span>
              <h2>List an item</h2>
            </div>
            <span className="form-star">✳</span>
          </div>

          <p className="form-description">
            Add the details below to donate your clothing.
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
                placeholder="Describe the item, its colour, style and any details..."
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
              <label htmlFor="image">Upload clothing image</label>
              <input
                id="image"
                name="image"
                type="file"
                accept="image/*"
                onChange={handleImageChange}
              />
              <small>Select a photo from your device.</small>
            </div>

            {preview && (
              <div className="donate-preview">
                <p>Image preview</p>
                <img
                  src={preview}
                  alt="Clothing item preview"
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
              {loading ? "Uploading and submitting..." : "Submit Donation ↗"}
            </button>

            {message && (
              <p
                className={`donate-message ${
                  message.startsWith("Your donation") ? "success" : "error"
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

export default Donate;
