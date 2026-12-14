import { BrowserRouter, Routes, Route } from "react-router-dom";

import Login from "./Login";
import Signup from "./Signup";
import Browse from "./Browse";
import Home from "./Home";
import Donate from "./Donate";
import Swap from "./Swap";
import SwapRequests from "./SwapRequests";
import MyListings from "./MyListings";
import DonationRequests from "./DonationRequests";
import Rent from "./Rent";
import RentalRequests from "./RentalRequests";
import Resell from "./Resell";
import ResellRequests from "./ResellRequests";
import Upcycle from "./Upcycle";

function App() {
  return (
    <BrowserRouter>
      <Routes>

        <Route path="/" element={<Home />} />

        <Route path="/login" element={<Login />} />

        <Route path="/signup" element={<Signup />} />

        <Route path="/browse" element={<Browse />} />

        <Route path="/donate" element={<Donate />} />

        <Route path="/swap" element={<Swap />} />

        <Route path="/rent" element={<Rent />} />

        <Route path="/resell" element={<Resell />} />

        <Route path="/upcycle" element={<Upcycle />} />

        <Route
          path="/swap-requests"
          element={<SwapRequests />}
        />

        <Route
          path="/my-listings"
          element={<MyListings />}
        />

        <Route
          path="/donation-requests"
          element={<DonationRequests />}
        />

        <Route
          path="/rental-requests"
          element={<RentalRequests />}
        />

        <Route
          path="/resell-requests"
          element={<ResellRequests />}
        />

      </Routes>
    </BrowserRouter>
  );
}

export default App;