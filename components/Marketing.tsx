import React from "react";

type PageHeaderProps = {
  title: string;
  description?: string;
  meta?: string;
  children?: React.ReactNode;
};

export const PageHeader = ({
  title,
  description,
  meta,
  children,
}: PageHeaderProps) => (
  <header className="border-b">
    <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6 sm:py-20">
      <h1 className="max-w-2xl text-4xl font-semibold tracking-tight sm:text-5xl">
        {title}
      </h1>
      {description && (
        <p className="mt-4 max-w-2xl text-lg leading-relaxed text-muted-foreground">
          {description}
        </p>
      )}
      {meta && <p className="mt-4 text-sm text-muted-foreground">{meta}</p>}
      {children && <div className="mt-8 flex flex-wrap gap-3">{children}</div>}
    </div>
  </header>
);

type SectionProps = {
  title?: string;
  description?: string;
  muted?: boolean;
  children: React.ReactNode;
};

export const Section = ({
  title,
  description,
  muted,
  children,
}: SectionProps) => (
  <section className={muted ? "border-b bg-muted/30" : "border-b"}>
    <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 sm:py-16">
      {title && (
        <div className="mb-8 max-w-2xl">
          <h2 className="text-2xl font-semibold tracking-tight">{title}</h2>
          {description && (
            <p className="mt-2 leading-relaxed text-muted-foreground">
              {description}
            </p>
          )}
        </div>
      )}
      {children}
    </div>
  </section>
);

export const IconBadge = ({ children }: { children: React.ReactNode }) => (
  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
    {children}
  </div>
);
