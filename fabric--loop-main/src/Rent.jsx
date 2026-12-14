import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./App.css";

function Rent() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    title: "",
    description: "",
    category: "",
    size: "",
    condition: "",
    price: "",
    securityDeposit: ""
  });

  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value
    }));
  };

  const handleImage = (event) => {
    const file = event.target.files[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setMessage("Please select an image.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setMessage("Image must be smaller than 5 MB.");
      return;
    }

    setImage(file);
    setMessage("");

    const reader = new FileReader();

    reader.onload = () => {
      setPreview(reader.result);
    };

    reader.readAsDataURL(file);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (loading) return;

    const token = localStorage.getItem("token");

    if (!token) {
      navigate("/login");
      return;
    }

    if (!image) {
      setMessage("Please upload a clothing image.");
      return;
    }

    if (
      Number(form.price) < 1 ||
      Number(form.securityDeposit) < 1
    ) {
      setMessage("Enter a valid price and security deposit.");
      return;
    }

    setLoading(true);
    setMessage("");

    try {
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
            securityDeposit: Number(form.securityDeposit),
            listingType: "Rent",
            imageUrl
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to create rental listing."
        );
      }

      alert("Rental listing created successfully!");

      navigate("/browse");

    } catch (error) {
      setMessage(error.message);

    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="rent-page">

      <nav className="rent-nav">

        <Link to="/" className="donate-logo">
          FABRIC<span>LOOP.</span>
        </Link>

        <div>
          <Link to="/">Home</Link>
          <Link to="/browse">Explore ↗</Link>
        </div>

      </nav>

      <section className="rent-heading">

        <span>SHARE MORE. BUY LESS.</span>

        <h1>
          RENT YOUR
          <br />
          <em>CLOTHES.</em>
        </h1>

        <p>
          Earn from your wardrobe while giving others
          access to sustainable fashion.
        </p>

      </section>

      <div className="rent-layout">

        <form
          className="rent-form"
          onSubmit={handleSubmit}
        >

          <h2>Clothing Details</h2>

          <label>Clothing Title</label>

          <input
            name="title"
            placeholder="e.g. Floral Party Dress"
            value={form.title}
            onChange={handleChange}
            required
          />

          <label>Description</label>

          <textarea
            name="description"
            placeholder="Describe your clothing..."
            value={form.description}
            onChange={handleChange}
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
            <option>Men</option>
            <option>Women</option>
            <option>Kids</option>
            <option>Unisex</option>
          </select>

          <div className="rent-fields">

            <div>

              <label>Size</label>

              <select
                name="size"
                value={form.size}
                onChange={handleChange}
                required
              >
                <option value="">Select size</option>
                <option>XS</option>
                <option>S</option>
                <option>M</option>
                <option>L</option>
                <option>XL</option>
                <option>XXL</option>
                <option>Free Size</option>
              </select>

            </div>

            <div>

              <label>Condition</label>

              <select
                name="condition"
                value={form.condition}
                onChange={handleChange}
                required
              >
                <option value="">Select condition</option>
                <option>New</option>
                <option>Like New</option>
                <option>Good</option>
                <option>Fair</option>
              </select>

            </div>

          </div>

          <h2>Rental Pricing</h2>

          <label>Rent Per Day (₹)</label>

          <input
            type="number"
            name="price"
            min="1"
            step="1"
            placeholder="100"
            value={form.price}
            onChange={handleChange}
            required
          />

          <label>Refundable Security Deposit (₹)</label>

          <input
            type="number"
            name="securityDeposit"
            min="1"
            step="1"
            placeholder="500"
            value={form.securityDeposit}
            onChange={handleChange}
            required
          />

          <small>
            The deposit is collected directly from the
            renter and refunded after satisfactory return.
          </small>

          <label>Upload Clothing Image</label>

          <input
            type="file"
            accept="image/*"
            onChange={handleImage}
            required
          />

          {message && (
            <p className="rent-error">{message}</p>
          )}

          <button
            type="submit"
            className="rent-submit"
            disabled={loading}
          >
            {loading
              ? "Creating Listing..."
              : "List Clothing for Rent ↗"}
          </button>

        </form>

        <aside className="rent-preview">

          <span>LISTING PREVIEW</span>

          {preview ? (
            <img
              src={preview}
              alt="Clothing preview"
            />
          ) : (
            <div className="rent-placeholder">
              ♧
              <p>Your clothing image</p>
            </div>
          )}

          <h2>{form.title || "Your Clothing"}</h2>

          <p>{form.description || "Clothing description"}</p>

          <div className="rent-price-row">
            <span>Rent per day</span>
            <strong>₹{Number(form.price) || 0}</strong>
          </div>

          <div className="rent-price-row">
            <span>Refundable deposit</span>
            <strong>
              ₹{Number(form.securityDeposit) || 0}
            </strong>
          </div>

          <div className="rent-price-row">
            <span>Payable for one day</span>
            <strong>
              ₹{
                (Number(form.price) || 0) +
                (Number(form.securityDeposit) || 0)
              }
            </strong>
          </div>

          <div className="rent-note">

            <h3>How renting works</h3>

            <p>
              Accept a rental request, collect the payment
              and deposit, hand over the clothing, and
              refund the deposit after satisfactory return.
            </p>

            <p>
              Payments are arranged directly between users.
              Fabric Loop does not process or hold money.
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

export default Rent;