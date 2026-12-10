import React, { createContext, useState, useEffect, useContext } from "react";

const ThemeContext = createContext();

export const ThemeProvider = ({ children }) => {
  // LocalStorage-ல் யூசர் கடைசியாக என்ன தீம் வைத்தார் என்று தேடுகிறோம்
  const [theme, setTheme] = useState(() => {
    const savedTheme = localStorage.getItem("theme");
    return savedTheme ? savedTheme : "dark"; // MovieMania-வின் default dark என்பதால் dark
  });

  // theme மாறும்போது HTML டேக்கில் 'dark' கிளாஸை சேர்க்கிறோம்/நீக்குகிறோம்
  useEffect(() => {
    const root = window.document.documentElement;
    
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    
    // யூசர் அடுத்த முறை வரும்போது ஞாபகம் வைக்க சேவ் செய்கிறோம்
    localStorage.setItem("theme", theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prevTheme) => (prevTheme === "dark" ? "light" : "dark"));
  };

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);