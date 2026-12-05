import axios from 'axios';
import './App.css';
import React, { useEffect, useState } from 'react';

export default function App() {
  const [data, setData] = useState([]);
  const [inputData, setInputData] = useState('');
  const [searchData, setSearchData] = useState('nature');
  const [loading, setLoading] = useState(true);

  const UNSPLASH_ACCESS_KEY = import.meta.env.VITE_UNSPLASH_ACCESS_KEY;
  console.log(UNSPLASH_ACCESS_KEY);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const res = await axios.get('https://api.unsplash.com/search/photos', {
          headers: {
            Authorization: `Client-ID ${UNSPLASH_ACCESS_KEY}`
          },
          params: {
            query: searchData,
            per_page: 12
          }
        });
        setData(res.data.results);
      } catch (error) {
        console.error('Error fetching data from Unsplash:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [searchData]);

  return (
    <>
    <div className="min-h-[100dvh] w-full bg-gray-100 dark:bg-gray-900 text-black dark:text-white">
      {/* <div className="h-auto w-full flex flex-col items-center justify-center gap-4 pt-8">
        
        <label htmlFor="serach" className='h-[102px] w-[50%] flex justify-center flex-col '>
          <input
          type="text"
          id='serach'
          value={inputData}
          onChange={(e) => setInputData(e.target.value)}
          placeholder="Search Unsplash..."
          className="border border-gray-300 rounded-full w-full h-[50px] px-6"
        />
        {
          searchData && 
          (
            <p className='text-gray-400 px-4'>Serched Data: {searchData}</p>
          )
        }
        
        </label>
        
        <button
          onClick={() => {
            if (inputData.trim()) {
              setSearchData(inputData);
              setInputData('');
            }
          }}
          className="bg-blue-500 text-white px-4 py-2 rounded-md cursor-pointer"
        >
          Search
        </button>
      </div>

      <div className="p-6">
        {loading ? (
          <div className="flex h-64 items-center justify-center">
            <h1 className="text-2xl font-bold">Loading...</h1>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
            {data.map((item) => (
              <ImageBox
                key={item.id}
                src={item.urls.small}
                alt={item.alt_description || 'Unsplash Image'}
              />
            ))}
          </div>
        )}
      </div> */}

      <ServicePaymentUI />
    </div>

    

    </>
  );
}

function ImageBox({ src, alt }) {
  return (
    <div className="w-full overflow-hidden rounded-xl shadow-lg bg-white dark:bg-gray-800">
      <img
        src={src}
        alt={alt}
        className="w-full h-64 object-cover transition-transform duration-300 hover:scale-105"
      />
    </div>
  );
}

function ServicePaymentUI() {
  // states
  const [showDetails, setShowDetails] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState(null);
  const [dialog, setDialog] = useState(false);
  const [dialogMessage, setDialogMessage] = useState("");

  // dummy data
  const selectedPlan = {
    name: "Custom Plan",
    description: "Custom Plan Features",
    amount: 48000, // cents = $480.00
    features: [
      "Feature 1 included",
      "Feature 2 included",
      "Feature 3 included",
    ],
  };

  // mark options + availability
  const paymentOptions = [
    { label: "Credit Card", available: true },
    { label: "Debit Card", available: true },
    { label: "Pay Pal", available: true },
  ];

  const handleCheckout = () => {
    setIsProcessing(true);
    setTimeout(() => {
      alert(`Payment processed with ${selectedPayment || "no"} method`);
      setIsProcessing(false);
    }, 1500);
  };

  // handle click on payment options
  const handlePaymentClick = (option) => {
    if (!option.available) {
      // open dialog for unavailable option
      setDialogMessage(`${option.label} is currently unavailable.`);
      setDialog(true);
      return;
    }
    setSelectedPayment(option.label);
  };

  return (
    <div className="min-h-screen bg-[#0B0B0B] flex items-center justify-center p-6">
      <div className="w-full max-w-6xl text-white rounded-xl shadow-md p-6">
        {/* Title */}
        <div className="text-center space-y-1 mb-8">
          <h2 className="text-5xl pb-4">Service Payment</h2>
          <p className="text-gray-400 text-sm">
            Pay for your Plan to continue service or get a new one
          </p>
        </div>

        <main className="bg-[#1A1A1A] p-4 rounded-xl">
          {/* Two column container */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 ">
            {/* Left */}
            <div className="p-6 rounded-md flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between mb-2">
                  <div className="pb-2">
                    <h3 className="text-xl  font-medium text-gray-300">
                      Complete Your Payment
                    </h3>
                    <p className="text-xs mt-1 text-gray-500">
                      Please complete payment for your selected plan
                    </p>
                  </div>
                  <span className="text-sm text-gray-300">
                    Due Date: 10/17/2025
                  </span>
                </div>

                {/* Plan Card */}
                <div className="bg-[#2A2A2A] p-4 rounded-md space-y-2">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="font-medium text-xl">{selectedPlan.name}</p>
                      <p className="text-xs text-gray-400">
                        {selectedPlan.description}
                      </p>
                    </div>
                    <button
                      onClick={() => setShowDetails(!showDetails)}
                      className="text-xs text-blue-400 underline cursor-pointer"
                    >
                      {showDetails ? "Hide Details" : "See Details"}
                    </button>
                  </div>

                  <p className="text-2xl font-bold text-white bg-[#1f8bb9] w-fit px-3 py-1 rounded">
                    ${(selectedPlan.amount / 100).toFixed(2)}
                  </p>

                  {/* Animated Details Section */}
                  <div
                    className={`transition-all duration-500 overflow-hidden ${
                      showDetails ? "max-h-40 mt-4" : "max-h-0"
                    }`}
                  >
                    <div className="p-2 rounded-md">
                      <ul className="list-disc list-inside text-xs text-gray-300 space-y-1">
                        {selectedPlan.features.map((f, i) => (
                          <li key={i}>{f}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right */}
            <div className="bg-[#1A1A1A] p-6 rounded-md">
              <h3 className="text-xl font-medium text-gray-300 mb-1">
                Payment Method
              </h3>
              <p className="text-xs text-gray-500 mb-4 mt-1">
                Select the method to pay
              </p>

              <div className="space-y-3">
                {paymentOptions.map((option, idx) => {
                  const isSelected = selectedPayment === option.label;
                  const isDimmed =
                    selectedPayment !== null &&
                    selectedPayment !== option.label &&
                    option.available;

                  return (
                    <div
                      key={idx}
                      onClick={() => handlePaymentClick(option)}
                      className={`
                        bg-[#2A2A2A] p-4 rounded-md flex items-center justify-between
                        cursor-pointer border transition-all duration-300 relative
                        ${
                          isSelected
                            ? "border-[#1f8bb9]"
                            : "border-transparent"
                        }
                        ${
                          isDimmed
                            ? "opacity-50 hover:opacity-100"
                            : option.available
                            ? "opacity-100"
                            : "opacity-40"
                        }
                      `}
                    >
                      <div className="flex items-center space-x-3">
                        <div className="w-6 h-6 bg-gray-600 rounded-sm flex items-center justify-center">
                          <svg
                            className="w-4 h-4 text-white"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"
                            />
                          </svg>
                        </div>
                        <span className="text-sm">
                          {option.label}
                          {!option.available && (
                            <span className="text-xs ml-2 text-red-400">
                              (Unavailable)
                            </span>
                          )}
                        </span>
                      </div>
                      <span className="text-[10px] bg-[#B2FFD6] text-black px-2 py-1 rounded">
                        Secure Payment
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Button */}
          <div className="mt-6 flex justify-center items-center">
            <button
              onClick={handleCheckout}
              disabled={isProcessing || selectedPayment === null}
              className="w-[94%] bg-[#1f8bb9] hover:bg-[#1f8bb9d5] cursor-pointer disabled:bg-blue-400 disabled:cursor-not-allowed text-white rounded-md py-3 text-sm font-medium transition-colors"
            >
              {isProcessing
                ? "Processing..."
                : `Proceed with ${
                    selectedPayment ? selectedPayment : "Payment"
                  }`}
            </button>
          </div>
        </main>
      </div>

      {/* Dialog box */}
      {dialog && (
        <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-60 z-50">
          <div className="bg-[#1A1A1A] rounded-lg p-6 w-80 text-center">
            <h3 className="text-4xl font-semibold mb-4">Payment Option</h3>
            <p className="text-md text-gray-300 mb-6">{dialogMessage}</p>
            <button
              onClick={() => setDialog(false)}
              className="w-full cursor-pointer bg-[#1f8bb9] hover:bg-[#1f8bb9d5] text-white px-4 py-2 rounded-md"
            >
              OK
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
