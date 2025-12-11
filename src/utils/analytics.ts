import ReactGA from "react-ga4";

export const initGA = () => {
  // Replace with your actual Measurement ID if available, or use an env var
  // For now we'll just leave it as a placeholder or check for env
  const measurementId = import.meta.env.VITE_GA_MEASUREMENT_ID;
  if (measurementId) {
    ReactGA.initialize(measurementId);
  }
};

export const logEvent = (category: string, action: string, label?: string) => {
  ReactGA.event({
    category,
    action,
    label,
  });
};

export const logPageView = () => {
  ReactGA.send({ hitType: "pageview", page: window.location.pathname });
};
