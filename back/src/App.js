import React, { useState } from "react";
import axios from "axios";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

export default function App() {
  const [step, setStep] = useState(1); // 1: Login, 2: OTP
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [token, setToken] = useState("");

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      const response = await axios.post("http://localhost:3000/api/auth/login", {
        username,
        password,
      });

      toast.success(response.data.message);
      setStep(2); // Move to OTP screen
    } catch (error) {
      toast.error("Invalid credentials. Try again.");
    }
  };

  const handleOTPSubmit = async (e) => {
    e.preventDefault();
    try {
      const response = await axios.post("http://localhost:3000/api/auth/verify-otp", {
        username,
        otp,
      });

      setToken(response.data.token);
      toast.success("Login successful!");
    } catch (error) {
      toast.error("Invalid OTP. Try again.");
    }
  };

  return (
    <div className="flex justify-center items-center h-screen bg-gray-100">
      <ToastContainer />
      <div className="w-96 p-6 bg-white shadow-md rounded-lg">
        {token ? (
          <h2 className="text-xl font-bold text-green-600">✅ Login Successful!</h2>
        ) : step === 1 ? (
          <>
            <h2 className="text-xl font-bold mb-4">🔐 Admin Login</h2>
            <form onSubmit={handleLogin}>
              <input
                type="text"
                placeholder="Username"
                className="w-full p-2 mb-3 border rounded"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
              <input
                type="password"
                placeholder="Password"
                className="w-full p-2 mb-3 border rounded"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button className="w-full bg-blue-500 text-white p-2 rounded" type="submit">
                Login
              </button>
            </form>
          </>
        ) : (
          <>
            <h2 className="text-xl font-bold mb-4">📩 Enter OTP</h2>
            <form onSubmit={handleOTPSubmit}>
              <input
                type="text"
                placeholder="Enter OTP"
                className="w-full p-2 mb-3 border rounded"
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                required
              />
              <button className="w-full bg-green-500 text-white p-2 rounded" type="submit">
                Verify OTP
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
