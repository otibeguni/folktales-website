import type { IStory } from '@/types';

const Card = (props: IStory) => {
  const basePath = props.language === 'en' ? '' : `/${props.language}`;

  return (
    <a
      href={`${basePath}/stories/${props.slug}`}
      className="card border border-line bg-panel card-md no-underline shadow-sm transition hover:scale-105"
    >
      <div className="card-body">
        <div className="card-title">{props.title}</div>
        <p>{props.category}</p>
      </div>
    </a>
  );
};

export default Card;
