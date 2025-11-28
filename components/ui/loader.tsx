import React, { FC } from "react";
import { ThreeCircles, Bars } from "react-loader-spinner";
import { Loader2 } from "lucide-react";

const Container: FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="flex items-center justify-center w-full h-screen bg-white">
    {children}
  </div>
);

const Loading = () => {
  return (
    <Container>
      <div className="flex flex-col items-center space-y-2">
        <Loader2 className="w-8 h-8 animate-spin text-gray-600" />
        <span className="text-gray-700">Loading...</span>
      </div>
    </Container>
  );
};

function PageLoader() {
  return (
    <Container>
      <ThreeCircles
        height="80"
        width="80"
        color="purple"
        ariaLabel="three-dots-loading"
      />
    </Container>
  );
}

function FileLoader() {
  return (
    <Container>
      <Bars
        height="80"
        width="80"
        color="purple"
        ariaLabel="three-dots-loading"
      />
    </Container>
  );
}

const Spinner: FC<{ size?: string }> = ({ size = "h-5 w-5" }) => {
  return (
    <div
      className={`animate-spin rounded-full border-2 border-t-transparent ${size} border-gray-500`}
    />
  );
};

export { PageLoader,Spinner, Loading, FileLoader };

