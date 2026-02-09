import { useLocation } from "react-router-dom";
import { useRef, useEffect, useState, type ReactNode } from "react";

interface PageTransitionProps {
  children: ReactNode;
}

export function PageTransition({ children }: PageTransitionProps) {
  const location = useLocation();
  const [displayChildren, setDisplayChildren] = useState(children);
  const [transitionStage, setTransitionStage] = useState<"enter" | "exit">("enter");
  const prevPathRef = useRef(location.pathname);

  useEffect(() => {
    if (location.pathname !== prevPathRef.current) {
      setTransitionStage("exit");
      prevPathRef.current = location.pathname;
    }
  }, [location.pathname]);

  useEffect(() => {
    if (transitionStage === "exit") {
      const timeout = setTimeout(() => {
        setDisplayChildren(children);
        setTransitionStage("enter");
      }, 150);
      return () => clearTimeout(timeout);
    }
  }, [transitionStage, children]);

  // Also update children when they change and we're in enter state
  useEffect(() => {
    if (transitionStage === "enter") {
      setDisplayChildren(children);
    }
  }, [children, transitionStage]);

  return (
    <div
      className={`transition-all duration-200 ease-out ${
        transitionStage === "enter"
          ? "opacity-100 translate-y-0"
          : "opacity-0 translate-y-2"
      }`}
    >
      {displayChildren}
    </div>
  );
}
