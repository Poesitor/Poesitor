import Image from "next/image";
import Link from "next/link";

const Header = () => {
  return (
    <header>
      <Link href={"/"}>
        <Image
          src={"/poesitor-logo-light.svg"}
          width={200}
          height={100}
          alt="Poesitor logo"
          className="logo-dark h-auto"
          loading="eager"
        />
        <Image
          src={"/poesitor-logo-dark.svg"}
          width={200}
          height={100}
          alt="Poesitor logo"
          className="logo-light h-auto"
          loading="eager"
        />
      </Link>
    </header>
  );
};

export default Header;
