import { useEffect, useState } from "react";
import axios from "axios";
import BreedCard from "./components/BreedCard";

function App() {
  const [breeds, setBreeds] = useState([]);

  useEffect(() => {
    axios.get("https://dogapi.dog/api/v2/breeds")
      .then(res => setBreeds(res.data.data))
      .catch(err => console.error(err));
  }, []);

  return (
    <div className="min-h-screen p-6 flex items-center flex-col justify-center bg-amber-100">
      <h1 className="text-5xl font-bold text-center mb-6 text-white drop-shadow-[0_1.2px_1.2px_rgba(0,0,0.2,0.8)]">Dog Breed Explorer</h1>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {breeds.map(breed => (
          <BreedCard key={breed.id} breed={breed.attributes} />
        ))}
      </div>
    </div>
  );
}

export default App;
