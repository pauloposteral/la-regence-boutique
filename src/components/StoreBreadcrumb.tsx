import { Fragment } from "react";
import { Link } from "react-router-dom";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb";

interface StoreBreadcrumbProps {
  trail?: { label: string; to: string }[];
  current: string;
}

const StoreBreadcrumb = ({ trail = [], current }: StoreBreadcrumbProps) => (
  <Breadcrumb className="py-5">
    <BreadcrumbList>
      {[{ label: "Início", to: "/" }, ...trail].map((step) => (
        <Fragment key={step.to}>
          <BreadcrumbItem><BreadcrumbLink asChild><Link to={step.to}>{step.label}</Link></BreadcrumbLink></BreadcrumbItem>
          <BreadcrumbSeparator />
        </Fragment>
      ))}
      <BreadcrumbItem><BreadcrumbPage>{current}</BreadcrumbPage></BreadcrumbItem>
    </BreadcrumbList>
  </Breadcrumb>
);

export default StoreBreadcrumb;
