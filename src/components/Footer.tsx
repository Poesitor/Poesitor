const Footer = () => {
  const currentYear = new Date().getFullYear();
  return (
    <footer className="w-full h-12 flex items-center justify-center">
      <strong className="px-3">Poesitor</strong> © {currentYear}
    </footer>
  );
};

export default Footer;
