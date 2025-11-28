"use client"

import mq from "@/lib/utilities/mediaQueries";
import * as React from "react";
import styled from "styled-components";
// import { motion, HTMLMotionProps } from "framer-motion";

const StyledMain = styled.main`
  grid-area: m;
  ${mq('mobileS')(`

    width: 100%;
    margin: 0;
    background: red;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    align-items: center;
    min-height: 100vh;
    max-height: 9000px;
  `)}

  ${mq('tablet')(`
    height: 100%;
    display: flex;
    justify-content: center;
    align-items: center;
  `)}
`;

const Main = React.forwardRef<HTMLElement, React.ComponentProps<"main">>(
  ({ className, ...props }, ref) => {
    return <StyledMain ref={ref} className={className} {...props} />;
  }
);
Main.displayName = "Main";

export default Main;
