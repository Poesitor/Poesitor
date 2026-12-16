import Image from "next/image";
import Link from "next/link";

const Header = () => {
  return (
    <header>
      <Link href={"/"}>
        <Image src={"/logo.svg"} width={200} height={100} alt="Poesitor logo" />
      </Link>
    </header>
  );
};

export default Header;
