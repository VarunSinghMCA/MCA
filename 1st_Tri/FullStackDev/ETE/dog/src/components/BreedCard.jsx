

function BreedCard({ breed }) {
  const { name, description, life, male_weight, female_weight, hypoallergenic } = breed;

  return (
    <div className="backdrop-blur-md bg-white/30 border border-white/40 rounded-2xl shadow-lg hover:shadow-2xl transition p-6 flex flex-col items-center min-w-[260px] max-w-xs mx-auto" style={{boxShadow: '0 8px 32px 0 rgba(31, 38, 135, 0.25)'}}>
      <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[#f9982f] to-[#254252] flex items-center justify-center mb-4 shadow-lg">
        <span role="img" aria-label="dog" className="text-3xl">🐶</span>
      </div>
      <h2 className="text-2xl font-bold mb-2 text-center text-[#254252] drop-shadow">{name}</h2>
      <p className="text-gray-700 text-sm mb-4 text-center italic">{description || "No description available."}</p>
      <div className="w-full text-sm text-gray-800 bg-white/40 rounded-lg p-3 mb-2 shadow">
        <p><span className="font-bold text-[#f9982f]">Lifespan:</span> {life?.min}-{life?.max} years</p>
        <p><span className="font-bold text-[#f9982f]">Male Weight:</span> {male_weight?.min}-{male_weight?.max} lbs</p>
        <p><span className="font-bold text-[#f9982f]">Female Weight:</span> {female_weight?.min}-{female_weight?.max} lbs</p>
        <p><span className="font-bold text-[#f9982f]">Hypoallergenic:</span> {hypoallergenic ? <span className="text-green-600 font-bold">✅ Yes</span> : <span className="text-red-500 font-bold">❌ No</span>}</p>
      </div>
    </div>
  );
}

export default BreedCard;
